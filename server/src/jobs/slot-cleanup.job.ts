import prisma from "../config/prisma"
import { addSlotToCache } from "../services/slot/slot.cache"

export const cleanupExpiredSlots = async () => {

  const now = new Date()

  /**
   * Find expired reservations
   */
  const expiredSlots = await prisma.slot.findMany({
    where: {
      status: "RESERVED",
      reservedUntil: {
        lt: now
      }
    }
  })

  if (!expiredSlots.length) {
    return
  }

  /**
   * Update slots in DB
   */
  await prisma.slot.updateMany({
    where: {
      id: {
        in: expiredSlots.map(s => s.id)
      }
    },
    data: {
      status: "AVAILABLE",
      reservedUntil: null
    }
  })

  /**
   * Restore slots back to Redis index
   */
  for (const slot of expiredSlots) {

    await addSlotToCache(
      slot.doctorId,
      slot.date.toISOString().split("T")[0],
      String(slot.startTime)
    )

  }

  console.log(`Released ${expiredSlots.length} expired reserved slots`)
}