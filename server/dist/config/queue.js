"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.initQueues = exports.notificationQueue = exports.bookingQueue = exports.appointmentQueue = exports.slotQueue = exports.systemQueue = void 0;
const bullmq_1 = require("bullmq");
const redis_1 = __importDefault(require("./redis"));
/**
 * ----------------------------------------
 * COMMON QUEUE OPTIONS
 * ----------------------------------------
 */
const defaultOptions = {
    connection: redis_1.default,
    defaultJobOptions: {
        attempts: 3,
        backoff: {
            type: "exponential",
            delay: 5000
        },
        removeOnComplete: true,
        removeOnFail: false
    }
};
/**
 * ----------------------------------------
 * SYSTEM QUEUE
 * (cron jobs, cleanup, maintenance)
 * ----------------------------------------
 */
exports.systemQueue = new bullmq_1.Queue("system-queue", defaultOptions);
/**
 * ----------------------------------------
 * SLOT QUEUE
 * (slot generation / rebuild heavy jobs)
 * ----------------------------------------
 */
exports.slotQueue = new bullmq_1.Queue("slot-queue", defaultOptions);
/**
 * ----------------------------------------
 * 🔥 APPOINTMENT QUEUE (IMPORTANT FIX)
 * (event-driven appointment processing)
 * ----------------------------------------
 */
exports.appointmentQueue = new bullmq_1.Queue("appointment-queue", defaultOptions);
/**
 * ----------------------------------------
 * BOOKING QUEUE (Scale fix)
 * ----------------------------------------
 */
exports.bookingQueue = new bullmq_1.Queue("booking-queue", defaultOptions);
/**
 * ----------------------------------------
 * NOTIFICATION QUEUE
 * ----------------------------------------
 */
exports.notificationQueue = new bullmq_1.Queue("notification-queue", defaultOptions);
/**
 * ----------------------------------------
 * SCHEDULE SLOT CLEANUP JOB
 * Runs every 60 seconds
 * ----------------------------------------
 */
async function scheduleSlotCleanup() {
    try {
        await exports.systemQueue.add("slot-cleanup", {}, {
            repeat: {
                every: 60000 // 60 sec
            },
            jobId: "slot-cleanup-job"
        });
        console.log("✅ Slot cleanup scheduler initialized");
    }
    catch (error) {
        console.error("❌ Failed to schedule slot cleanup job", error);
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
        await exports.systemQueue.add("appointment-reminders", {}, {
            repeat: {
                every: 300000 // 5 mins
            },
            jobId: "appointment-reminders-job"
        });
        console.log("✅ Appointment reminders scheduler initialized");
    }
    catch (error) {
        console.error("❌ Failed to schedule appointment reminders job", error);
    }
}
/**
 * ----------------------------------------
 * INIT FUNCTION (call once on server start)
 * ----------------------------------------
 */
const initQueues = async () => {
    await scheduleSlotCleanup();
    await scheduleAppointmentReminders();
};
exports.initQueues = initQueues;
