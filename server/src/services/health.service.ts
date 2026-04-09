import prisma from "../config/prisma"
import redis from "../config/redis"

export const checkHealth = async () => {

  let dbStatus = "disconnected"
  let redisStatus = "disconnected"

  // DATABASE CHECK
  try {
    await prisma.$connect()
    dbStatus = "connected"
  } catch (error) {
    console.error("Database health check failed:", error)
    dbStatus = "error"
  }

  // REDIS CHECK
  try {
    await redis.ping()
    redisStatus = "connected"
  } catch (error) {
    console.error("Redis health check failed:", error)
    redisStatus = "error"
  }

  return {
    status: "ok",
    uptime: process.uptime(),
    services: {
      database: dbStatus,
      redis: redisStatus
    },
    timestamp: new Date().toISOString()
  }
}