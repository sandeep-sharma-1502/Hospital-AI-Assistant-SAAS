import prisma from "../config/prisma"
import { rebuildDoctorSlots } from "./slot/slot.rebuild"
import { notificationQueue } from "../queues/notification.queue"

export const getDoctorBlocks = async (doctorId: number) => {

  return prisma.doctorBlock.findMany({
    where: {
      doctorId,
      deletedAt: null
    },
    orderBy: {
      date: "desc"
    }
  })

}

/**
 * Extracts the "HH:mm" section from "YYYY-MM-DDTHH:mm" and converts to minutes.
 */
function timeToMinutes(dateTimeRaw: string): number {
  if (!dateTimeRaw || !dateTimeRaw.includes("T")) return 0
  const timePart = dateTimeRaw.split("T")[1] // "10:30"
  if (!timePart) return 0
  const [hrs, mins] = timePart.split(":").map(Number)
  return (hrs * 60) + mins
}

/**
 * Queues cancellation email notifications for affected appointments
 */
async function notifyAffectedPatients(affectedIds: number[], doctorName: string, reason: string) {
  for (const id of affectedIds) {
    const appointment = await prisma.appointment.findUnique({
      where: { id },
      select: { patientId: true }
    })
    if (appointment?.patientId) {
      await notificationQueue.add("send-cancel-notification", {
        appointmentId: id,
        patientId: appointment.patientId,
        doctorName,
        cancellationReason: reason
      })
    }
  }
}

export const createDoctorBlock = async (data: any) => {

  const block = await prisma.doctorBlock.create({
    data: {
      doctorId: Number(data.doctorId),
      reason: data.reason,
      date: new Date(data.startTime.split("T")[0] + "T00:00:00.000Z"),
      startTime: timeToMinutes(data.startTime),
      endTime: timeToMinutes(data.endTime),
      blockType: (() => {
        const valid = ["MEETING", "SURGERY", "ADMIN", "PERSONAL", "EMERGENCY"]
        const t = String(data.blockType || "")
        return (valid.includes(t) ? t : "ADMIN") as "MEETING" | "SURGERY" | "ADMIN" | "PERSONAL" | "EMERGENCY"
      })(),
      isFullDay: false,
      status: "ACTIVE"
    }
  })

  const dateObj = new Date(block.date)

  // Get the doctor's name for email
  const doctor = await prisma.doctor.findUnique({
    where: { id: block.doctorId },
    select: { name: true }
  })

  /**
   * 1️⃣ Find overlapping appointments
   */
  const overlapping = await prisma.appointment.findMany({
    where: {
      doctorId: block.doctorId,
      date: dateObj,
      startTime: { lt: block.endTime },
      endTime: { gt: block.startTime },
      status: { not: "CANCELLED" }
    },
    select: { id: true }
  })

  /**
   * 2️⃣ Cancel them all
   */
  if (overlapping.length > 0) {
    await prisma.appointment.updateMany({
      where: { id: { in: overlapping.map(a => a.id) } },
      data: {
        status: "CANCELLED",
        cancellationReason: `Doctor schedule administratively blocked: ${block.reason || 'Manual Block'}`,
        cancelledAt: new Date()
      }
    })

    // 3️⃣ Email each affected patient (non-blocking)
    notifyAffectedPatients(
      overlapping.map(a => a.id),
      doctor?.name || "Doctor",
      block.reason || "Administrative schedule change"
    ).catch(err => console.error("❌ Notify patients error:", err))
  }

  /**
   * 4️⃣ Rebuild slots for that date
   */
  await rebuildDoctorSlots(
    block.doctorId,
    block.date.toISOString()
  )

  return block

}

export const updateDoctorBlock = async (id: number, data: any) => {

  // Get existing block BEFORE update (to know old date)
  const existing = await prisma.doctorBlock.findUnique({ where: { id } })

  const block = await prisma.doctorBlock.update({
    where: { id },
    data: {
      reason: data.reason !== undefined ? data.reason : undefined,
      date: data.startTime ? new Date(data.startTime.split("T")[0] + "T00:00:00.000Z") : undefined,
      startTime: data.startTime ? timeToMinutes(data.startTime) : undefined,
      endTime: data.endTime ? timeToMinutes(data.endTime) : undefined,
    }
  })

  // Get the doctor's name for email
  const doctor = await prisma.doctor.findUnique({
    where: { id: block.doctorId },
    select: { name: true }
  })

  /**
   * 1️⃣ Find and cancel overlapping appointments in NEW block window
   */
  const overlapping = await prisma.appointment.findMany({
    where: {
      doctorId: block.doctorId,
      date: new Date(block.date),
      startTime: { lt: block.endTime },
      endTime: { gt: block.startTime },
      status: { not: "CANCELLED" }
    },
    select: { id: true }
  })

  if (overlapping.length > 0) {
    await prisma.appointment.updateMany({
      where: { id: { in: overlapping.map(a => a.id) } },
      data: {
        status: "CANCELLED",
        cancellationReason: `Doctor schedule updated/blocked: ${block.reason || 'Administrative Block'}`,
        cancelledAt: new Date()
      }
    })

    notifyAffectedPatients(
      overlapping.map(a => a.id),
      doctor?.name || "Doctor",
      block.reason || "Administrative schedule change"
    ).catch(err => console.error("❌ Notify patients error:", err))
  }

  /**
   * 2️⃣ Rebuild OLD date's slots (if date changed, restore availability for old date)
   */
  if (existing && existing.date.toISOString() !== block.date.toISOString()) {
    await rebuildDoctorSlots(block.doctorId, existing.date.toISOString())
  }

  /**
   * 3️⃣ Rebuild NEW date's slots
   */
  await rebuildDoctorSlots(
    block.doctorId,
    block.date.toISOString()
  )

  return block

}

export const deleteDoctorBlock = async (id: number) => {

  const block = await prisma.doctorBlock.update({
    where: { id },
    data: {
      deletedAt: new Date()
    }
  })

  await rebuildDoctorSlots(
    block.doctorId,
    block.date.toISOString()
  )

  return block

}