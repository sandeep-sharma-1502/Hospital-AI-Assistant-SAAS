import prisma from "../config/prisma"
import { rebuildDoctorSlots } from "./slot/slot.rebuild"
import { notificationQueue } from "../queues/notification.queue"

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

/**
 * Maps incoming string values (e.g "Casual", "Sick") to strict Prisma Enums
 */
const mapLeaveType = (raw: string | undefined): any => {
  if (!raw) return "PERSONAL";
  const upper = raw.toUpperCase();
  if (["VACATION", "SICK", "CONFERENCE", "EMERGENCY", "PERSONAL"].includes(upper)) {
    return upper;
  }
  // Soft mapping for synonymous words
  if (upper === "CASUAL") return "PERSONAL";
  if (upper === "MEDICAL") return "SICK";
  
  return "PERSONAL"; // Safe fallback
};

export const createLeave = async (data: any) => {

  const leave = await prisma.doctorLeave.create({
    data: {
      doctorId: Number(data.doctorId),
      startDate: new Date(data.startDate),
      endDate: new Date(data.endDate),
      leaveType: data.leaveType ? mapLeaveType(data.leaveType) : undefined,
      reason: data.reason || data.description || undefined,
      isFullDay: data.isFullDay !== undefined ? Boolean(data.isFullDay) : true,
      startTime: data.startTime ? Number(data.startTime) : undefined,
      endTime: data.endTime ? Number(data.endTime) : undefined,
      status: "APPROVED"
    }
  })

  const startDate = new Date(leave.startDate)
  const endDate = new Date(leave.endDate)

  // Get the doctor's name for email
  const doctor = await prisma.doctor.findUnique({
    where: { id: leave.doctorId },
    select: { name: true }
  })

  /**
   * 1️⃣ Find and cancel overlapping appointments
   */
  const overlapping = await prisma.appointment.findMany({
    where: {
      doctorId: leave.doctorId,
      date: { gte: startDate, lte: endDate },
      status: { not: "CANCELLED" }
    },
    select: { id: true }
  })

  if (overlapping.length > 0) {
    await prisma.appointment.updateMany({
      where: { id: { in: overlapping.map(a => a.id) } },
      data: {
        status: "CANCELLED",
        cancellationReason: "Doctor on leave",
        cancelledAt: new Date()
      }
    })

    // 2️⃣ Email each affected patient (non-blocking)
    notifyAffectedPatients(
      overlapping.map(a => a.id),
      doctor?.name || "Doctor",
      "Doctor is on scheduled leave"
    ).catch(err => console.error("❌ Notify patients error:", err))
  }

  /**
   * 3️⃣ Rebuild slots
   */
  let date = new Date(startDate)

  while (date <= endDate) {

    await rebuildDoctorSlots(
      leave.doctorId,
      date.toISOString()
    )

    date.setDate(date.getDate() + 1)
  }

  return leave
}

export const getLeaves = async (doctorId: number) => {

  return prisma.doctorLeave.findMany({
    where: {
      doctorId,
      deletedAt: null
    },
    orderBy: {
      startDate: "desc"
    }
  })
}

export const deleteLeave = async (id: number) => {

  const leave = await prisma.doctorLeave.update({
    where: { id },
    data: {
      deletedAt: new Date()
    }
  })

  const startDate = new Date(leave.startDate)
  const endDate = new Date(leave.endDate)

  /**
   * Rebuild slots after leave removal
   */
  let date = new Date(startDate)

  while (date <= endDate) {

    await rebuildDoctorSlots(
      leave.doctorId,
      date.toISOString()
    )

    date.setDate(date.getDate() + 1)
  }

  return leave
}

export const updateLeave = async (id: number, data: any) => {

  return await prisma.$transaction(async (tx) => {

    /**
     * 1️⃣ Get existing leave
     */
    const existingLeave = await tx.doctorLeave.findUnique({
      where: { id }
    })

    if (!existingLeave || existingLeave.deletedAt) {
      throw new Error("Leave not found")
    }

    const oldStart = new Date(existingLeave.startDate)
    const oldEnd = new Date(existingLeave.endDate)

    /**
     * 2️⃣ Rebuild OLD slots (restore availability)
     */
    let oldDate = new Date(oldStart)

    while (oldDate <= oldEnd) {

      await rebuildDoctorSlots(
        existingLeave.doctorId,
        oldDate.toISOString().split("T")[0]
      )

      oldDate.setDate(oldDate.getDate() + 1)
    }

    /**
     * 3️⃣ Update leave
     */
    const updatedLeave = await tx.doctorLeave.update({
      where: { id },
      data: {
        leaveType: data.leaveType ? mapLeaveType(data.leaveType) : undefined,
        startDate: data.startDate ? new Date(data.startDate) : undefined,
        endDate: data.endDate ? new Date(data.endDate) : undefined,
        reason: data.reason || data.description || undefined,
        isFullDay: data.isFullDay !== undefined ? Boolean(data.isFullDay) : undefined,
        startTime: data.startTime ? Number(data.startTime) : undefined,
        endTime: data.endTime ? Number(data.endTime) : undefined,
      }
    })

    const newStart = new Date(updatedLeave.startDate)
    const newEnd = new Date(updatedLeave.endDate)

    /**
     * 4️⃣ Cancel appointments in NEW range
     */
    await tx.appointment.updateMany({
      where: {
        doctorId: updatedLeave.doctorId,
        date: {
          gte: newStart,
          lte: newEnd
        },
        status: {
          not: "CANCELLED"
        }
      },
      data: {
        status: "CANCELLED",
        cancellationReason: "Doctor on leave (updated)",
        cancelledAt: new Date()
      }
    })

    /**
     * 5️⃣ Rebuild NEW slots
     */
    let newDate = new Date(newStart)

    while (newDate <= newEnd) {

      await rebuildDoctorSlots(
        updatedLeave.doctorId,
        newDate.toISOString().split("T")[0]
      )

      newDate.setDate(newDate.getDate() + 1)
    }

    return updatedLeave
  })
}