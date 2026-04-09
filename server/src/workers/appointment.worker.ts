import { Worker } from "bullmq"
import redis from "../config/redis"
import prisma from "../config/prisma"
import { notificationQueue } from "../config/queue"
import { EVENTS } from "../utils/events"

const worker = new Worker(
  "appointment-queue",
  async (job) => {

    console.log(`🚀 Processing appointment event: ${job.name}`)

    try {

      switch (job.name) {

        /**
         * Appointment Created
         */
        case EVENTS.APPOINTMENT_CREATED: {

          const appointment = await prisma.appointment.findUnique({
            where: { id: job.data.appointmentId },
            include: {
              patient: true,
              doctor: true
            }
          })

          if (!appointment) {
            console.warn("⚠️ Appointment not found:", job.data)
            return
          }

          await notificationQueue.add("send-confirmation", {
            appointmentId: appointment.id,
            patientId: appointment.patientId,
            doctorName: appointment.doctor.name
          })

          console.log("✅ Appointment confirmation queued")

          break
        }

        /**
         * Appointment Rescheduled
         */
        case EVENTS.APPOINTMENT_RESCHEDULED: {

          const appointment = await prisma.appointment.findUnique({
            where: { id: job.data.newAppointmentId },
            include: {
              patient: true,
              doctor: true
            }
          })

          if (!appointment) {
            console.warn("⚠️ Appointment not found:", job.data)
            return
          }

          await notificationQueue.add("send-reschedule-notification", {
            appointmentId: appointment.id,
            patientId: appointment.patientId,
            doctorName: appointment.doctor.name
          })

          console.log("✅ Reschedule notification queued")

          break
        }

        /**
         * Appointment Cancelled
         */
        case EVENTS.APPOINTMENT_CANCELLED: {

          const appointment = await prisma.appointment.findUnique({
            where: { id: job.data.appointmentId },
            include: {
              patient: true,
              doctor: true
            }
          })

          if (!appointment) {
            console.warn("⚠️ Appointment not found:", job.data)
            return
          }

          await notificationQueue.add("send-cancel-notification", {
            appointmentId: appointment.id,
            patientId: appointment.patientId,
            doctorName: appointment.doctor.name
          })

          console.log("✅ Cancellation notification queued")

          break
        }

        /**
         * Slot Reserved
         */
        case EVENTS.SLOT_RESERVED: {
          console.log("ℹ️ Slot reserved:", job.data)
          break
        }

        /**
         * Slot Released
         */
        case EVENTS.SLOT_RELEASED: {
          console.log("ℹ️ Slot released:", job.data)
          break
        }

        default:
          console.warn("❓ Unknown event:", job.name)
      }

    } catch (error) {

      console.error("❌ Worker processing failed:", {
        jobId: job.id,
        event: job.name,
        data: job.data,
        error
      })

      throw error // important for retry
    }

  },
  {
    connection: redis,
    concurrency: 5 // 🔥 parallel processing
  }
)

/**
 * Worker Events
 */
worker.on("completed", (job) => {
  console.log(`✅ Appointment job completed ${job.id}`)
})

worker.on("failed", (job, err) => {
  console.error(`❌ Appointment job failed ${job?.id}`, err)
})