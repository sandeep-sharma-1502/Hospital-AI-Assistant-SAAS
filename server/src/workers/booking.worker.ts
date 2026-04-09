import { Worker } from "bullmq"
import redis from "../config/redis"
import { bookAppointment } from "../services/appointment.service"
import { publishEvent } from "../lib/event-bus"

const worker = new Worker(
  "booking-queue",
  async (job) => {
    console.log(`🚀 Processing booking job: ${job.id}`)

    try {
      const { slotId, patientId, mode, source } = job.data

      // Execute booking transaction
      const result = await bookAppointment({ slotId, patientId, mode, source })
      
      // Store success result in redis for the frontend to poll
      await redis.setex(`booking_status:${job.id}`, 300, JSON.stringify({ 
        status: "SUCCESS", 
        result 
      }))

      return result

    } catch (error: any) {
      console.error("❌ Booking worker processing failed:", error)
      
      // Store failure result
      await redis.setex(`booking_status:${job.id}`, 300, JSON.stringify({ 
        status: "FAILED", 
        error: error.message || "Unknown error occurred" 
      }))

      throw error
    }
  },
  {
    connection: redis,
    concurrency: 10 // parallel processing for flash sales
  }
)

/**
 * Worker Events
 */
worker.on("completed", (job) => {
  console.log(`✅ Booking job completed ${job.id}`)
})

worker.on("failed", (job, err) => {
  console.error(`❌ Booking job failed ${job?.id}`, err)
})
