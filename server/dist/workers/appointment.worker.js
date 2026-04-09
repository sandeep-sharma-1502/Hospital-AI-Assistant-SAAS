"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const bullmq_1 = require("bullmq");
const redis_1 = __importDefault(require("../config/redis"));
const prisma_1 = __importDefault(require("../config/prisma"));
const queue_1 = require("../config/queue");
const events_1 = require("../utils/events");
const worker = new bullmq_1.Worker("appointment-queue", async (job) => {
    console.log(`🚀 Processing appointment event: ${job.name}`);
    try {
        switch (job.name) {
            /**
             * Appointment Created
             */
            case events_1.EVENTS.APPOINTMENT_CREATED: {
                const appointment = await prisma_1.default.appointment.findUnique({
                    where: { id: job.data.appointmentId },
                    include: {
                        patient: true,
                        doctor: true
                    }
                });
                if (!appointment) {
                    console.warn("⚠️ Appointment not found:", job.data);
                    return;
                }
                await queue_1.notificationQueue.add("send-confirmation", {
                    appointmentId: appointment.id,
                    patientId: appointment.patientId,
                    doctorName: appointment.doctor.name
                });
                console.log("✅ Appointment confirmation queued");
                break;
            }
            /**
             * Appointment Rescheduled
             */
            case events_1.EVENTS.APPOINTMENT_RESCHEDULED: {
                const appointment = await prisma_1.default.appointment.findUnique({
                    where: { id: job.data.newAppointmentId },
                    include: {
                        patient: true,
                        doctor: true
                    }
                });
                if (!appointment) {
                    console.warn("⚠️ Appointment not found:", job.data);
                    return;
                }
                await queue_1.notificationQueue.add("send-reschedule-notification", {
                    appointmentId: appointment.id,
                    patientId: appointment.patientId,
                    doctorName: appointment.doctor.name
                });
                console.log("✅ Reschedule notification queued");
                break;
            }
            /**
             * Appointment Cancelled
             */
            case events_1.EVENTS.APPOINTMENT_CANCELLED: {
                const appointment = await prisma_1.default.appointment.findUnique({
                    where: { id: job.data.appointmentId },
                    include: {
                        patient: true,
                        doctor: true
                    }
                });
                if (!appointment) {
                    console.warn("⚠️ Appointment not found:", job.data);
                    return;
                }
                await queue_1.notificationQueue.add("send-cancel-notification", {
                    appointmentId: appointment.id,
                    patientId: appointment.patientId,
                    doctorName: appointment.doctor.name
                });
                console.log("✅ Cancellation notification queued");
                break;
            }
            /**
             * Slot Reserved
             */
            case events_1.EVENTS.SLOT_RESERVED: {
                console.log("ℹ️ Slot reserved:", job.data);
                break;
            }
            /**
             * Slot Released
             */
            case events_1.EVENTS.SLOT_RELEASED: {
                console.log("ℹ️ Slot released:", job.data);
                break;
            }
            default:
                console.warn("❓ Unknown event:", job.name);
        }
    }
    catch (error) {
        console.error("❌ Worker processing failed:", {
            jobId: job.id,
            event: job.name,
            data: job.data,
            error
        });
        throw error; // important for retry
    }
}, {
    connection: redis_1.default,
    concurrency: 5 // 🔥 parallel processing
});
/**
 * Worker Events
 */
worker.on("completed", (job) => {
    console.log(`✅ Appointment job completed ${job.id}`);
});
worker.on("failed", (job, err) => {
    console.error(`❌ Appointment job failed ${job?.id}`, err);
});
