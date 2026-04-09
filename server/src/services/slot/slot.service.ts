import prisma from "../../config/prisma"
import redis from "../../config/redis"
import { removeSlotFromCalendar } from "./slot.calendar"
import { deleteSlotsCache } from "./slot.cache"
import { removeSlotFromReadModel } from "../../read-models/slot.read-model"
import { saveOutboxEvent } from "../outbox.service"
import { EVENTS } from "../../utils/events"
import { acquireSlotLock } from "./slot.lock"

/**
 * Fetch ALL slots (used by /slots)
 */
export const fetchSlots = async (
  doctorId: number,
  date: Date
) => {

  const startOfDay = new Date(date)
  startOfDay.setHours(0, 0, 0, 0)

  const endOfDay = new Date(date)
  endOfDay.setHours(23, 59, 59, 999)

  return prisma.slot.findMany({
    where: {
      doctorId,
      date: {
        gte: startOfDay,
        lte: endOfDay
      },
      deletedAt: null
    },
    orderBy: {
      startTime: "asc"
    }
  })
}


/**
 * Fetch ONLY available slots (used by booking UI)
 */
export const getAvailableSlots = async ({
  doctorId,
  department,
  date
}: {
  doctorId?: number
  department?: string
  date: string
}) => {

  // --- Redis Read Segregation (Caching) ---
  const cacheKey = `api:slots:${doctorId || 'all'}:${department || 'all'}:${date}`
  
  try {
    const cachedResponse = await redis.get(cacheKey)
    if (cachedResponse) {
      return JSON.parse(cachedResponse)
    }
  } catch (err) {
    console.error("Redis slot read error:", err)
  }

  const startOfDay = new Date(date)
  startOfDay.setHours(0, 0, 0, 0)

  const endOfDay = new Date(date)
  endOfDay.setHours(23, 59, 59, 999)

  const slots = await prisma.slot.findMany({
    where: {
      doctorId: doctorId || undefined,

      doctor: department
        ? {
            department: {
              slug: department
            }
          }
        : undefined,

      date: {
        gte: startOfDay,
        lte: endOfDay
      },

      status: "AVAILABLE",
      deletedAt: null
    },
    include: {
      doctor: true
    },
    orderBy: {
      startTime: "asc"
    }
  })

  try {
    // Cache the result for 15 seconds. 
    // This allows massive read-scale while keeping staleness very low.
    // If a slot is booked within this window, the DB lock prevents double-booking.
    await redis.setex(cacheKey, 15, JSON.stringify(slots))
  } catch (err) {
    console.error("Redis slot write error:", err)
  }

  return slots
}


/**
 * Reserve slot (with distributed lock)
 */
export const reserveSlot = async (
  slotId: number,
  patientId: number
) => {

  const lock = await acquireSlotLock(slotId)

  try {

    const existingSlot = await prisma.slot.findUnique({
      where: { id: slotId }
    })

    if (!existingSlot) throw new Error("Slot not found")
    if (existingSlot.deletedAt) throw new Error("Slot is deleted")

    // Handle expired reservation
    if (
      existingSlot.status === "RESERVED" &&
      existingSlot.reservedUntil &&
      existingSlot.reservedUntil.getTime() < Date.now()
    ) {

      await prisma.slot.update({
        where: { id: slotId },
        data: {
          status: "AVAILABLE",
          reservedUntil: null
        }
      })

      existingSlot.status = "AVAILABLE"
    }

    if (existingSlot.status !== "AVAILABLE") {
      throw new Error("Slot not available")
    }

    const reservedUntil = new Date(Date.now() + 10 * 60 * 1000)

    const updatedSlot = await prisma.$transaction(async (tx) => {

      const slot = await tx.slot.update({
        where: { id: slotId },
        data: {
          status: "RESERVED",
          reservedUntil
        }
      })

      await saveOutboxEvent(
        tx,
        EVENTS.SLOT_RESERVED,
        {
          slotId: slot.id,
          doctorId: slot.doctorId,
          patientId
        }
      )

      return slot
    })

    const dateKey = updatedSlot.date.toISOString().split("T")[0]

    // Redis cleanup
    try {
      await removeSlotFromCalendar(
        updatedSlot.doctorId,
        dateKey,
        String(updatedSlot.startTime)
      )
    } catch (err) {
      console.error("Calendar cleanup error:", err)
    }

    try {
      await removeSlotFromReadModel(
        updatedSlot.doctorId,
        dateKey,
        String(updatedSlot.startTime)
      )
    } catch (err) {
      console.error("Read model cleanup error:", err)
    }

    try {
      await deleteSlotsCache(updatedSlot.doctorId, dateKey)
    } catch (err) {
      console.error("Cache cleanup error:", err)
    }

    return updatedSlot

  } finally {
    await (lock as any).release()
  }

}


/**
 * Release reserved slot
 */
export const releaseSlot = async (slotId: number) => {

  const slot = await prisma.slot.findUnique({
    where: { id: slotId }
  })

  if (!slot) throw new Error("Slot not found")

  return prisma.slot.update({
    where: { id: slotId },
    data: {
      status: "AVAILABLE",
      reservedUntil: null
    }
  })
}