import { Worker } from "bullmq"
import redis from "../config/redis"
import prisma from "../config/prisma"
import { notificationQueue } from "../config/queue"
import { processOutbox } from "./outbox.worker"

console.log("Queue worker started")

// Start processing outbox messages
setInterval(async () => {
  try {
    await processOutbox()
  } catch (error) {
    console.error("Outbox processing failed:", error)
  }
}, 2000)

// System Queue Worker (Cron Jobs)
const systemWorker = new Worker(
  "system-queue",
  async (job) => {
    if (job.name === "appointment-reminders") {
      console.log("⏳ Processing appointment reminders cron job...");

      const now = new Date();
      // Server local time
      const currentMinutes = now.getHours() * 60 + now.getMinutes();
      
      // Calculate 30 minute window (between 25 to 35 mins from now to account for 5min cron)
      const targetStartMin = currentMinutes + 25;
      const targetStartMax = currentMinutes + 35;

      const todayStart = new Date();
      todayStart.setHours(0, 0, 0, 0);
      const todayEnd = new Date();
      todayEnd.setHours(23, 59, 59, 999);

      const upcomingAppointments = await prisma.appointment.findMany({
        where: {
          status: "CONFIRMED",
          date: {
            gte: todayStart,
            lte: todayEnd,
          },
          startTime: {
            gte: targetStartMin,
            lte: targetStartMax,
          },
        },
        include: {
          patient: true,
          doctor: true,
        },
      });

      for (const apt of upcomingAppointments) {
        if (!apt.patient?.email) continue;

        // Check if reminder notification already exists
        const existing = await prisma.notification.findFirst({
          where: {
            type: "APPOINTMENT_REMINDER",
            entityType: "APPOINTMENT",
            entityId: apt.id,
          },
        });

        if (existing) continue;

        // Queue the email in notification system
        await notificationQueue.add("sendReminder", {
          appointmentId: apt.id,
          patientId: apt.patient.id,
          patientName: apt.patient.name,
          patientEmail: apt.patient.email,
          doctorName: apt.doctor.name,
          startTime: apt.startTime,
          date: apt.date,
        });

        // Record notification creation
        await prisma.notification.create({
          data: {
            userType: "PATIENT",
            userId: apt.patient.id,
            title: "Appointment Reminder",
            message: `Reminder: Appointment with ${apt.doctor.name} starts in 30 minutes.`,
            type: "APPOINTMENT_REMINDER",
            channel: "EMAIL",
            status: "PENDING",
            entityType: "APPOINTMENT",
            entityId: apt.id,
          },
        });

        console.log(`✅ Queued reminder for appointment ${apt.id} (Patient: ${apt.patient.email})`);
      }
    }
  },
  { connection: redis }
);

systemWorker.on("completed", (job) => {
  if (job.name !== "slot-cleanup") {
    console.log(`✅ System job completed: ${job.name}`);
  }
});

systemWorker.on("failed", (job, err) => {
  console.error(`❌ System job failed: ${job?.name}`, err);
});