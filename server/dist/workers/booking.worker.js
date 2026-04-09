"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const bullmq_1 = require("bullmq");
const redis_1 = __importDefault(require("../config/redis"));
const appointment_service_1 = require("../services/appointment.service");
const worker = new bullmq_1.Worker("booking-queue", async (job) => {
    console.log(`🚀 Processing booking job: ${job.id}`);
    try {
        const { slotId, patientId, mode, source } = job.data;
        // Execute booking transaction
        const result = await (0, appointment_service_1.bookAppointment)({ slotId, patientId, mode, source });
        // Store success result in redis for the frontend to poll
        await redis_1.default.setex(`booking_status:${job.id}`, 300, JSON.stringify({
            status: "SUCCESS",
            result
        }));
        return result;
    }
    catch (error) {
        console.error("❌ Booking worker processing failed:", error);
        // Store failure result
        await redis_1.default.setex(`booking_status:${job.id}`, 300, JSON.stringify({
            status: "FAILED",
            error: error.message || "Unknown error occurred"
        }));
        throw error;
    }
}, {
    connection: redis_1.default,
    concurrency: 10 // parallel processing for flash sales
});
/**
 * Worker Events
 */
worker.on("completed", (job) => {
    console.log(`✅ Booking job completed ${job.id}`);
});
worker.on("failed", (job, err) => {
    console.error(`❌ Booking job failed ${job?.id}`, err);
});
