"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.rebuildDoctorSlots = void 0;
const prisma_1 = __importDefault(require("../../config/prisma"));
const slot_cache_1 = require("./slot.cache");
const slot_read_model_1 = require("../../read-models/slot.read-model");
const slot_generation_job_1 = require("../../jobs/slot-generation.job");
const rebuildDoctorSlots = async (doctorId, date) => {
    const dateObj = new Date(date);
    const dateKey = dateObj.toISOString().split("T")[0];
    /**
     * Fetch existing slots
     */
    const existingSlots = await prisma_1.default.slot.findMany({
        where: {
            doctorId,
            date: dateObj
        }
    });
    /**
     * Remove from Redis
     */
    await Promise.all(existingSlots.map(async (slot) => {
        await (0, slot_cache_1.removeSlotFromCache)(doctorId, dateKey, String(slot.startTime));
        await (0, slot_read_model_1.removeSlotFromReadModel)(doctorId, dateKey, String(slot.startTime));
    }));
    /**
     * Delete slots from DB
     */
    await prisma_1.default.slot.deleteMany({
        where: {
            doctorId,
            date: dateObj
        }
    });
    /**
     * Get schedule
     */
    const schedule = await prisma_1.default.schedule.findFirst({
        where: {
            doctorId,
            isActive: true
        }
    });
    if (!schedule)
        return;
    /**
     * Regenerate slots
     */
    await (0, slot_generation_job_1.generateDoctorSlots)({
        doctorId,
        date,
        startTime: String(schedule.startTime),
        endTime: String(schedule.endTime),
        duration: schedule.slotDuration || 15
    });
};
exports.rebuildDoctorSlots = rebuildDoctorSlots;
