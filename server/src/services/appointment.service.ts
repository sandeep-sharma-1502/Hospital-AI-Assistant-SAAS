import prisma from "../config/prisma"
import { acquireSlotLock } from "./slot/slot.lock"
import {
  removeSlotFromCalendar,
  addSlotToCalendar
} from "./slot/slot.calendar"

import { addSlotToReadModel, removeSlotFromReadModel } from "../read-models/slot.read-model"

import { notificationQueue } from "../queues/notification.queue"
import { publishEvent } from "../lib/event-bus"
import { EVENTS } from "../utils/events"
import { createRazorpayOrder } from "./payment.service"

type BookAppointmentInput = {
  slotId: number
  patientId: number
  source: "ADMIN" | "PATIENT" | "AI" | "SYSTEM"
  mode?: "DIRECT" | "PAYMENT"   // ✅ NEW
}

/**
 * GET ALL APPOINTMENTS
 */
export const getAppointments = async (query: any) => {

  const { doctorId, patientId, date, status, page, limit } = query

  const pageNum = Number(page) || 1;
  const limitNum = Number(limit) || 10;
  const skip = (pageNum - 1) * limitNum;

  const where: any = {
    deletedAt: null
  }

  if (doctorId) where.doctorId = Number(doctorId)
  if (patientId) where.patientId = Number(patientId)
  if (status && status !== 'All') where.status = status.toUpperCase()

  if (date) {
    where.date = new Date(date)
  }

  const [appointments, total] = await Promise.all([
    prisma.appointment.findMany({
      where,
      include: {
        doctor: true,
        patient: true,
        slot: true
      },
      orderBy: {
        date: "desc"
      },
      skip,
      take: limitNum
    }),
    prisma.appointment.count({ where })
  ]);

  return {
    appointments,
    meta: {
      total,
      page: pageNum,
      limit: limitNum,
      totalPages: Math.ceil(total / limitNum)
    }
  }
}


/**
 * GET APPOINTMENT BY ID
 */
export const getAppointmentById = async (id: number) => {

  const appointment = await prisma.appointment.findUnique({
    where: { id },
    include: {
      doctor: true,
      patient: true,
      slot: true
    }
  })

  if (!appointment) {
    throw new Error("Appointment not found")
  }

  return appointment
}


/**
 * BOOK APPOINTMENT
 */
export const bookAppointment = async (
  data: BookAppointmentInput
) => {

  if (!data.slotId || !data.patientId) {
    throw new Error("slotId and patientId are required")
  }

  const mode = data.mode || "DIRECT" // ✅ default

  const lock = await acquireSlotLock(data.slotId)

  try {

    let rzpOrder: any = null;
    let amount = 500;

    const appointmentAndPaymentResult = await prisma.$transaction(async (tx) => {

      const slot = await tx.slot.findUnique({
        where: { id: data.slotId },
        include: { doctor: true }
      })

      if (!slot) {
        throw new Error("Slot not found")
      }

      if (slot.deletedAt) {
        throw new Error("Slot is deleted")
      }

      const patient = await tx.patient.findUnique({
        where: { id: data.patientId }
      })

      if (!patient) {
        throw new Error("Patient not found")
      }

      amount = slot.doctor.consultationFee || 500

      /**
       * 🔥 MODE BASED LOGIC (NEW)
       */
      if (mode === "DIRECT") {

        // ✅ Admin / AI flow
        if (slot.status !== "AVAILABLE") {
          throw new Error("Slot not available")
        }

      } else {

        // 💳 Payment flow
        if (slot.status !== "RESERVED") {
          throw new Error("Slot is not reserved")
        }

        if (
          slot.reservedUntil &&
          slot.reservedUntil.getTime() < Date.now()
        ) {

          await tx.slot.update({
            where: { id: slot.id },
            data: {
              status: "AVAILABLE",
              reservedUntil: null,
            }
          })

          throw new Error("Slot reservation expired")
        }

      }

      const existingAppointment =
        await tx.appointment.findUnique({
          where: { slotId: slot.id }
        })

      if (existingAppointment) {
        throw new Error("Appointment already exists")
      }

      // If payment mode, we need the order Id FIRST (created above? No, external API shouldn't block transactions)
      // But we must create the DB record. We will do it outside or inside. Rapid API call inside TX is okay if it's super fast, 
      // but to be safe we should pre-create it or post-create it. Let's pre-create it before the transaction starts if possible.
      // Wait, we need the appointment ID to create the receipt ID. Let's just create an appointment first.

      const appointment = await tx.appointment.create({
        data: {
          doctorId: slot.doctorId,
          slotId: slot.id,
          patientId: data.patientId,
          date: slot.date,
          startTime: slot.startTime,
          endTime: slot.endTime,
          bookedBy: data.source,
          status: mode === "PAYMENT" ? "PENDING" : "CONFIRMED",
          paymentStatus: mode === "PAYMENT" ? "PENDING" : null,
          paymentAmount: mode === "PAYMENT" ? amount : null,
        }
      })

      if (mode === "DIRECT") {
        await tx.slot.update({
          where: { id: slot.id },
          data: {
            status: "BOOKED",
            reservedUntil: null,
          }
        })
      } else {
         // Keep it RESERVED until payment webhook hits
         await tx.slot.update({
           where: { id: slot.id },
           data: {
             reservedUntil: new Date(Date.now() + 15 * 60 * 1000) // Extend lock for 15 mins for payment
           }
         })
      }

      return appointment

    })

    // Now if mode is PAYMENT, create razorpay order OUTSIDE the main slot transaction
    let paymentData = null;
    if (mode === "PAYMENT") {
      rzpOrder = await createRazorpayOrder(amount, `apt_${appointmentAndPaymentResult.id}`)
      
      paymentData = await prisma.payment.create({
        data: {
           appointmentId: appointmentAndPaymentResult.id,
           patientId: data.patientId,
           amount,
           razorpayOrderId: rzpOrder.id,
           status: "PENDING"
        }
      })
    }

    const appointment = appointmentAndPaymentResult;

    await removeSlotFromCalendar(
      appointment.doctorId,
      appointment.date as any,
      String(appointment.startTime)
    )

    const dateKey = appointment.date.toISOString().split("T")[0]
    await removeSlotFromReadModel(
      appointment.doctorId,
      dateKey,
      String(appointment.startTime)
    )

    try {

      await publishEvent(EVENTS.APPOINTMENT_CREATED, {
        appointmentId: appointment.id,
        patientId: appointment.patientId,
        doctorId: appointment.doctorId
      })

    } catch (err) {
      console.error("Failed to emit appointment event", err)
    }

    try {

      // Convert integer minutes from midnight to a Date for the reminder
      const minutesSinceMidnight = appointment.startTime
      const apptDate = new Date(appointment.date)
      apptDate.setHours(Math.floor(minutesSinceMidnight / 60), minutesSinceMidnight % 60, 0, 0)
      const appointmentTime = apptDate

      const reminderTime = new Date(
        appointmentTime.getTime() - 30 * 60 * 1000
      )

      const delay = reminderTime.getTime() - Date.now()

      if (delay > 0) {

        await notificationQueue.add(
          "sendReminder",
          { appointmentId: appointment.id },
          { delay }
        )

      }

    } catch (err) {
      console.error("Failed to schedule reminder", err)
    }

    return {
      appointment,
      paymentOrder: rzpOrder
    }

  } catch (error) {

    console.error("Appointment booking failed:", error)
    throw error

  } finally {
    try {
      await (lock as any).release()
    } catch (err) {
      console.error("Failed to release slot lock", err)
    }
  }

}


/**
 * CANCEL APPOINTMENT
 */
export const cancelAppointment = async (
  appointmentId: number
) => {

  const appointment = await prisma.appointment.findUnique({
    where: { id: appointmentId },
    include: { slot: true }
  })

  if (!appointment) {
    throw new Error("Appointment not found")
  }

  if (appointment.status === "CANCELLED") {
    throw new Error("Appointment already cancelled")
  }

  const lock = await acquireSlotLock(appointment.slotId)

  try {

    await prisma.$transaction(async (tx) => {

      await tx.appointment.update({
        where: { id: appointmentId },
        data: {
          status: "CANCELLED",
          cancelledAt: new Date()
        }
      })

      await tx.slot.update({
        where: { id: appointment.slotId },
        data: {
          status: "AVAILABLE"
        }
      })

    })

    await addSlotToCalendar(
      appointment.doctorId,
      appointment.date as any,
      String(appointment.startTime)
    )

    const dateKey =
      appointment.date.toISOString().split("T")[0]

    await addSlotToReadModel(
      appointment.doctorId,
      dateKey,
      String(appointment.startTime)
    )

    await publishEvent(EVENTS.APPOINTMENT_CANCELLED, {
      appointmentId: appointment.id,
      patientId: appointment.patientId,
      doctorId: appointment.doctorId
    })

  } finally {
    await (lock as any).release()
  }

}


/**
 * RESCHEDULE APPOINTMENT
 */
export const rescheduleAppointment = async (
  appointmentId: number,
  newSlotId: number
) => {

  const oldAppointment = await prisma.appointment.findUnique({
    where: { id: appointmentId },
    include: { slot: true }
  })

  if (!oldAppointment) {
    throw new Error("Appointment not found")
  }

  if (oldAppointment.status === "CANCELLED") {
    throw new Error("Appointment already cancelled")
  }

  const lock = await acquireSlotLock(newSlotId)

  try {

    const result = await prisma.$transaction(async (tx) => {

      const newSlot = await tx.slot.findUnique({
        where: { id: newSlotId }
      })

      if (!newSlot) {
        throw new Error("New slot not found")
      }

      if (newSlot.status !== "AVAILABLE") {
        throw new Error("New slot not available")
      }

      await tx.appointment.update({
        where: { id: appointmentId },
        data: {
          status: "CANCELLED",
          cancelledAt: new Date()
        }
      })

      await tx.slot.update({
        where: { id: oldAppointment.slotId },
        data: { status: "AVAILABLE" }
      })

      const newAppointment = await tx.appointment.create({
        data: {
          doctorId: newSlot.doctorId,
          slotId: newSlot.id,
          patientId: oldAppointment.patientId,
          date: newSlot.date,
          startTime: newSlot.startTime,
          endTime: newSlot.endTime,
          bookedBy: oldAppointment.bookedBy,
          rescheduledFromId: oldAppointment.id,
          status: "CONFIRMED"
        }
      })

      await tx.slot.update({
        where: { id: newSlot.id },
        data: { status: "BOOKED" }
      })

      return newAppointment

    })

    await removeSlotFromCalendar(
      result.doctorId,
      result.date as any,
      String(result.startTime)
    )

    await publishEvent(EVENTS.APPOINTMENT_RESCHEDULED, {
      oldAppointmentId: appointmentId,
      newAppointmentId: result.id
    })

    return result

  } finally {
    await (lock as any).release()
  }

}

/**
 * UPDATE APPOINTMENT (Admin)
 */
export const updateAppointment = async (id: number, data: any) => {

  const appointment = await prisma.appointment.findUnique({
    where: { id },
  })

  if (!appointment) {
    throw new Error("Appointment not found")
  }

  // If marked as cancelled via dropdown, execute the dedicated cancel flow
  if (data.status === "CANCELLED" && appointment.status !== "CANCELLED") {
    // We should ideally call the cancel logic, or omit it from the payload
    // but the frontend handles cancel via a separate "X" button.
    throw new Error("Cannot cancel via update endpoint. Use the abort function.");
  }

  return prisma.appointment.update({
    where: { id },
    data,
    include: {
      doctor: true,
      patient: true,
      slot: true
    }
  })

}