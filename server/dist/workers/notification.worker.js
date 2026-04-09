"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const bullmq_1 = require("bullmq");
const redis_1 = __importDefault(require("../config/redis"));
const prisma_1 = __importDefault(require("../config/prisma"));
const nodemailer_1 = __importDefault(require("../config/nodemailer"));
const email_templates_1 = require("../config/email-templates");
const worker = new bullmq_1.Worker("notification-queue", async (job) => {
    console.log("Processing notification job:", job.name);
    try {
        switch (job.name) {
            /**
             * Appointment Reminder
             */
            case "sendReminder": {
                console.log("⏳ Processing reminder for appointment:", job.data.appointmentId);
                const { appointmentId, patientName, patientEmail, doctorName, startTime } = job.data;
                // Formatting time (e.g. 600 -> 10:00 AM)
                const hrs = Math.floor(startTime / 60);
                const mins = startTime % 60;
                const ampm = hrs >= 12 ? "PM" : "AM";
                const displayHrs = hrs % 12 === 0 ? 12 : hrs % 12;
                const timeString = `${displayHrs}:${String(mins).padStart(2, "0")} ${ampm}`;
                let html = email_templates_1.APPOINTMENT_REMINDER_TEMPLATE;
                html = html.replace("{{patientName}}", patientName || "Patient");
                html = html.replace("{{doctorName}}", doctorName || "Doctor");
                html = html.replace("{{time}}", timeString);
                await nodemailer_1.default.sendMail({
                    from: `"MedFlow" <${process.env.SMTP_USER}>`,
                    to: patientEmail,
                    subject: `Reminder: Appointment with ${doctorName} in 30 Mins`,
                    html
                });
                await prisma_1.default.notification.updateMany({
                    where: {
                        entityId: appointmentId,
                        entityType: "APPOINTMENT",
                        type: "APPOINTMENT_REMINDER",
                        status: "PENDING"
                    },
                    data: {
                        status: "SENT",
                        sentAt: new Date()
                    }
                });
                console.log(`✅ Reminder email successfully sent to ${patientEmail}`);
                break;
            }
            /**
             * Appointment Confirmation
             */
            case "send-confirmation": {
                console.log("Appointment confirmation:", job.data);
                break;
            }
            /**
             * Appointment Cancel Notification
             */
            case "send-cancel-notification": {
                const { appointmentId, patientId, doctorName, cancellationReason } = job.data;
                const patient = await prisma_1.default.user.findUnique({
                    where: { id: patientId },
                    select: { name: true, email: true }
                });
                if (!patient?.email) {
                    console.warn("⚠️ Patient email not found for appointment:", appointmentId);
                    break;
                }
                const appointment = await prisma_1.default.appointment.findUnique({
                    where: { id: appointmentId },
                    select: { date: true, startTime: true }
                });
                const dateStr = appointment?.date
                    ? new Date(appointment.date).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })
                    : "N/A";
                const mins = appointment?.startTime ?? 0;
                const hrs = Math.floor(mins / 60);
                const m = mins % 60;
                const ampm = hrs >= 12 ? "PM" : "AM";
                const displayH = hrs % 12 || 12;
                const timeStr = `${displayH}:${String(m).padStart(2, "0")} ${ampm}`;
                let html = email_templates_1.APPOINTMENT_CANCELLATION_TEMPLATE;
                html = html.replace("{{patientName}}", patient.name || "Patient");
                html = html.replace("{{doctorName}}", doctorName || "Doctor");
                html = html.replace("{{appointmentDate}}", dateStr);
                html = html.replace("{{appointmentTime}}", timeStr);
                html = html.replace("{{reason}}", cancellationReason || "Administrative schedule change");
                await nodemailer_1.default.sendMail({
                    from: `"MedFlow" <${process.env.SMTP_USER}>`,
                    to: patient.email,
                    subject: `Appointment Cancelled – ${doctorName}`,
                    html
                });
                console.log(`✅ Cancellation email sent to ${patient.email}`);
                break;
            }
            /**
             * Appointment Reschedule Notification
             */
            case "send-reschedule-notification": {
                console.log("Appointment rescheduled:", job.data);
                break;
            }
            default:
                console.log("Unknown notification job:", job.name);
        }
    }
    catch (error) {
        console.error("Notification worker failed:", error);
        throw error;
    }
}, {
    connection: redis_1.default
});
/**
 * Worker events
 */
worker.on("completed", (job) => {
    console.log(`Notification job completed ${job.id}`);
});
worker.on("failed", (job, err) => {
    console.error(`Notification job failed ${job?.id}`, err);
});
