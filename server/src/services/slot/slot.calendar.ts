import redis from "../../config/redis"

/**
 * Convert date → YYYY-MM-DD safely (avoid timezone issues)
 */
const formatDate = (date: Date): string => {

  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, "0")
  const day = String(date.getDate()).padStart(2, "0")

  return `${year}-${month}-${day}`

}

/**
 * Redis key format
 */
const getKey = (doctorId: number): string => {
  return `slots:doctor:${doctorId}`
}

/**
 * Add slot startTime to Redis calendar
 */
export const addSlotToCalendar = async (
  doctorId: number,
  date: Date,
  startTime: string
) => {

  try {

    const key = getKey(doctorId)

    const score = Number(startTime)

    const pipeline = redis.pipeline()

    pipeline.zadd(key, score, String(startTime))

    /**
     * expire after 40 days
     */
    pipeline.expire(key, 60 * 60 * 24 * 40)

    await pipeline.exec()

  } catch (error) {

    console.error("Redis add slot error:", error)

  }

}

/**
 * Remove slot from Redis calendar
 */
export const removeSlotFromCalendar = async (
  doctorId: number,
  date: string,
  startTime: string
) => {

  try {

    const key = getKey(doctorId)

    await redis.zrem(key, startTime)

  } catch (error) {

    console.error("Redis remove slot error:", error)

  }

}

/**
 * Fetch available slot startTimes from Redis
 */
export const getCalendarSlots = async (
  doctorId: number,
  date: Date
): Promise<string[]> => {

  try {

    const key = getKey(doctorId)

    const result = await redis.zrange(key, 0, -1)

    if (!result || result.length === 0) {
      return []
    }

    return result

  } catch (error) {

    console.error("Redis get slots error:", error)

    return []

  }

}