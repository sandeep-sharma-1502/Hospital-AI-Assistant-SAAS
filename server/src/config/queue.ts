import { Queue } from "bullmq"
import redis from "./redis"

/**
 * ----------------------------------------
 * COMMON QUEUE OPTIONS
 * ----------------------------------------
 */
const defaultOptions = {
  connection: redis,
  defaultJobOptions: {
    attempts: 3,
    backoff: {
      type: "exponential",
      delay: 5000
    },
    removeOnComplete: true,
    removeOnFail: false
  }
}

/**
 * ----------------------------------------
 * SYSTEM QUEUE
 * (cron jobs, cleanup, maintenance)
 * ----------------------------------------
 */
export const systemQueue = new Queue(
  "system-queue",
  defaultOptions
)

/**
 * ----------------------------------------
 * SLOT QUEUE
 * (slot generation / rebuild heavy jobs)
 * ----------------------------------------
 */
export const slotQueue = new Queue(
  "slot-queue",
  defaultOptions
)

/**
 * ----------------------------------------
 * 🔥 APPOINTMENT QUEUE (IMPORTANT FIX)
 * (event-driven appointment processing)
 * ----------------------------------------
 */
export const appointmentQueue = new Queue(
  "appointment-queue",
  defaultOptions
)

/**
 * ----------------------------------------
 * BOOKING QUEUE (Scale fix)
 * ----------------------------------------
 */
export const bookingQueue = new Queue(
  "booking-queue",
  defaultOptions
)

/**
 * ----------------------------------------
 * NOTIFICATION QUEUE
 * ----------------------------------------
 */
export const notificationQueue = new Queue(
  "notification-queue",
  defaultOptions
)

/**
 * ----------------------------------------
 * SCHEDULE SLOT CLEANUP JOB
 * Runs every 60 seconds
 * ----------------------------------------
 */
async function scheduleSlotCleanup() {
  try {
    await systemQueue.add(
      "slot-cleanup",
      {},
      {
        repeat: {
          every: 60000 // 60 sec
        },
        jobId: "slot-cleanup-job"
      }
    )

    console.log("✅ Slot cleanup scheduler initialized")

  } catch (error) {
    console.error("❌ Failed to schedule slot cleanup job", error)
  }
}

/**
 * ----------------------------------------
 * SCHEDULE APPOINTMENT REMINDERS JOB
 * Runs every 5 minutes (300,000 ms)
 * ----------------------------------------
 */
async function scheduleAppointmentReminders() {
  try {
    await systemQueue.add(
      "appointment-reminders",
      {},
      {
        repeat: {
          every: 300000 // 5 mins
        },
        jobId: "appointment-reminders-job"
      }
    )
    console.log("✅ Appointment reminders scheduler initialized")
  } catch (error) {
    console.error("❌ Failed to schedule appointment reminders job", error)
  }
}

/**
 * ----------------------------------------
 * INIT FUNCTION (call once on server start)
 * ----------------------------------------
 */
export const initQueues = async () => {
  await scheduleSlotCleanup()
  await scheduleAppointmentReminders()
}