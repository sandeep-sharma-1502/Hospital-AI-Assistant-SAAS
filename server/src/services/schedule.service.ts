import prisma from "../config/prisma"
import { generateDoctorSlots } from "../jobs/slot-generation.job"
import { slotQueue } from "../config/queue"

/**
 * ✅ Get safe date (YYYY-MM-DD)
 */
function getTodayDate(): string {
  return new Date().toISOString().split("T")[0]
}

/**
 * ✅ Create or Update Schedule
 */
export async function createSchedule(data: any) {

  // 🔍 Check if schedule already exists
  const existing = await prisma.schedule.findFirst({
    where: {
      doctorId: data.doctorId,
      dayOfWeek: data.dayOfWeek,
      deletedAt: null
    }
  })

  let schedule

  if (existing) {
    // ✅ UPDATE
    schedule = await prisma.schedule.update({
      where: { id: existing.id },
      data
    })
  } else {
    // ✅ CREATE
    schedule = await prisma.schedule.create({
      data
    })
  }

  const today = new Date()

  /**
   * 🔥 FIX: Generate slots for next 30 days (ONLY matching weekday)
   */
  for (let i = 0; i < 30; i++) {

    const date = new Date()
    date.setDate(today.getDate() + i)

    const day = date.getDay()

    // ✅ Only generate for matching weekday
    if (day !== schedule.dayOfWeek) continue

    const dateStr = date.toISOString().split("T")[0]

    await generateDoctorSlots({
      doctorId: schedule.doctorId,
      date: dateStr,
      startTime: String(schedule.startTime),
      endTime: String(schedule.endTime),
      duration: schedule.slotDuration || 15
    })
  }

  /**
   * 🔥 Async rebuild (recommended for consistency)
   */
  await slotQueue.add(
    "rebuild-doctor-slots",
    {
      doctorId: schedule.doctorId,
      date: getTodayDate()
    },
    {
      attempts: 3,
      backoff: {
        type: "exponential",
        delay: 5000
      }
    }
  )

  return schedule
}

/**
 * ✅ Get all schedules of a doctor
 */
export async function getDoctorSchedules(doctorId: number) {

  return prisma.schedule.findMany({
    where: {
      doctorId,
      deletedAt: null
    },
    orderBy: {
      dayOfWeek: "asc"
    }
  })
}

/**
 * ✅ Update Schedule
 */
export async function updateSchedule(id: number, data: any) {

  const schedule = await prisma.schedule.update({
    where: { id },
    data
  })

  const today = new Date()

  /**
   * 🔥 FIX: Regenerate next 30 days (ONLY matching weekday)
   */
  for (let i = 0; i < 30; i++) {

    const date = new Date()
    date.setDate(today.getDate() + i)

    const day = date.getDay()

    if (day !== schedule.dayOfWeek) continue

    const dateStr = date.toISOString().split("T")[0]

    await generateDoctorSlots({
      doctorId: schedule.doctorId,
      date: dateStr,
      startTime: String(schedule.startTime),
      endTime: String(schedule.endTime),
      duration: schedule.slotDuration || 15
    })
  }

  /**
   * 🔥 Background rebuild
   */
  await slotQueue.add(
    "rebuild-doctor-slots",
    {
      doctorId: schedule.doctorId,
      date: getTodayDate()
    },
    {
      attempts: 3,
      backoff: {
        type: "exponential",
        delay: 5000
      }
    }
  )

  return schedule
}

/**
 * ✅ Delete Schedule (Soft Delete)
 */
export async function deleteSchedule(id: number) {

  const schedule = await prisma.schedule.update({
    where: { id },
    data: {
      deletedAt: new Date(),
      isActive: false
    }
  })

  /**
   * 🔥 Rebuild slots after delete
   */
  await slotQueue.add(
    "rebuild-doctor-slots",
    {
      doctorId: schedule.doctorId,
      date: getTodayDate()
    },
    {
      attempts: 3,
      backoff: {
        type: "exponential",
        delay: 5000
      }
    }
  )

  return schedule
}