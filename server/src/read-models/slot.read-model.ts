import redis from "../config/redis"
import { hhmmToMinutes } from "../utils/time.utils"

/**
 * 🔑 Redis key generator (single source of truth)
 */
const getKey = (doctorId: number, date: string): string => {
  return `slots:${doctorId}:${date}`
}

/**
 * Add slot to Redis read model
 * Sorted by time (minutes)
 */
export const addSlotToReadModel = async (
  doctorId: number,
  date: string,
  startTime: string
): Promise<void> => {

  const key = getKey(doctorId, date)

  try {

    const score = hhmmToMinutes(startTime) // ✅ always numeric

    await redis.zadd(
      key,
      score,        // sorting
      startTime     // "HH:mm"
    )

  } catch (error) {

    console.error("❌ addSlotToReadModel error:", {
      doctorId,
      date,
      startTime,
      error
    })

  }
}

/**
 * Remove slot from Redis read model
 */
export const removeSlotFromReadModel = async (
  doctorId: number,
  date: string,
  startTime: string
): Promise<void> => {

  const key = getKey(doctorId, date)

  try {

    await redis.zrem(key, startTime)

  } catch (error) {

    console.error("❌ removeSlotFromReadModel error:", {
      doctorId,
      date,
      startTime,
      error
    })

  }
}

/**
 * Get all slots for a doctor on a date
 */
export const findSlotsFromReadModel = async (
  doctorId: number,
  date: string
): Promise<string[]> => {

  const key = getKey(doctorId, date)

  try {

    const slots = await redis.zrange(key, 0, -1)

    return slots ?? []

  } catch (error) {

    console.error("❌ findSlotsFromReadModel error:", {
      doctorId,
      date,
      error
    })

    return []
  }
}

/**
 * Get slots within time range (FAST filtering in Redis)
 */
export const findSlotsInRange = async (
  doctorId: number,
  date: string,
  startTime: string,
  endTime: string
): Promise<string[]> => {

  const key = getKey(doctorId, date)

  try {

    const min = hhmmToMinutes(startTime)
    const max = hhmmToMinutes(endTime)

    const slots = await redis.zrangebyscore(
      key,
      min,
      max
    )

    return slots ?? []

  } catch (error) {

    console.error("❌ findSlotsInRange error:", {
      doctorId,
      date,
      startTime,
      endTime,
      error
    })

    return []
  }
}