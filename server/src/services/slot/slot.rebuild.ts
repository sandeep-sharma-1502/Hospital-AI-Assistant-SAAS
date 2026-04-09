import prisma from "../../config/prisma"
import { removeSlotFromCache } from "./slot.cache"
import { removeSlotFromReadModel } from "../../read-models/slot.read-model"
import { generateDoctorSlots } from "../../jobs/slot-generation.job"

export const rebuildDoctorSlots = async (
  doctorId: number,
  date: string
) => {

  const dateObj = new Date(date)

  const dateKey = dateObj.toISOString().split("T")[0]

  /**
   * Fetch existing slots
   */
  const existingSlots = await prisma.slot.findMany({
    where: {
      doctorId,
      date: dateObj
    }
  })

  /**
   * Remove from Redis
   */
  await Promise.all(
    existingSlots.map(async (slot) => {

      await removeSlotFromCache(
        doctorId,
        dateKey,
        String(slot.startTime)
      )

      await removeSlotFromReadModel(
        doctorId,
        dateKey,
        String(slot.startTime)
      )

    })
  )

  /**
   * Delete slots from DB
   */
  await prisma.slot.deleteMany({
    where: {
      doctorId,
      date: dateObj
    }
  })

  /**
   * Get schedule
   */
  const schedule = await prisma.schedule.findFirst({
    where: {
      doctorId,
      isActive: true
    }
  })

  if (!schedule) return

  /**
   * Regenerate slots
   */
  await generateDoctorSlots({
    doctorId,
    date,
    startTime: String(schedule.startTime),
    endTime: String(schedule.endTime),
    duration: schedule.slotDuration || 15
  })

}