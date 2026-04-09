import redis from "../../config/redis"
import { hhmmToMinutes } from "../../utils/time.utils"

/**
 * 🔑 Redis key generator (consistent across app)
 */
const getKey = (doctorId: number, date: string): string => {
  return `slots:${doctorId}:${date}`
}

/**
 * Add slot to Redis sorted set
 */
export const addSlotToCache = async (
  doctorId: number,
  date: string,
  startTime: string
): Promise<void> => {

  const key = getKey(doctorId, date)

  try {

    const score = hhmmToMinutes(startTime)

    if (isNaN(score)) {
      console.error("❌ Invalid startTime for Redis:", {
        doctorId,
        date,
        startTime
      })
      return
    }

    await redis.zadd(
      key,
      score,       // ✅ numeric score (minutes)
      startTime    // ✅ "HH:mm"
    )

  } catch (error) {

    console.error("❌ Redis add slot error:", {
      doctorId,
      date,
      startTime,
      error
    })

  }

}

/**
 * Get all slots for doctor on a date
 */
export const getSlotsFromCache = async (
  doctorId: number,
  date: string
): Promise<string[] | null> => {

  const key = getKey(doctorId, date)

  try {

    const slots = await redis.zrange(key, 0, -1)

    return slots.length ? slots : null

  } catch (error) {

    console.error("❌ Redis get slots error:", {
      doctorId,
      date,
      error
    })

    return null

  }

}

/**
 * Get slots in time range (FAST Redis filtering)
 */
export const getSlotsInRangeFromCache = async (
  doctorId: number,
  date: string,
  startTime: string,
  endTime: string
): Promise<string[] | null> => {

  const key = getKey(doctorId, date)

  try {

    const min = hhmmToMinutes(startTime)
    const max = hhmmToMinutes(endTime)

    const slots = await redis.zrangebyscore(
      key,
      min,
      max
    )

    return slots.length ? slots : null

  } catch (error) {

    console.error("❌ Redis range fetch error:", {
      doctorId,
      date,
      startTime,
      endTime,
      error
    })

    return null

  }

}

/**
 * Remove specific slot
 */
export const removeSlotFromCache = async (
  doctorId: number,
  date: string,
  startTime: string
): Promise<void> => {

  const key = getKey(doctorId, date)

  try {

    await redis.zrem(key, startTime)

  } catch (error) {

    console.error("❌ Redis remove slot error:", {
      doctorId,
      date,
      startTime,
      error
    })

  }

}

/**
 * Delete all slots for doctor on a date
 */
export const deleteSlotsCache = async (
  doctorId: number,
  date: string
): Promise<void> => {

  const key = getKey(doctorId, date)

  try {

    await redis.del(key)

  } catch (error) {

    console.error("❌ Redis delete slots error:", {
      doctorId,
      date,
      error
    })

  }

}