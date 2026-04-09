"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.createSchedule = createSchedule;
exports.getDoctorSchedules = getDoctorSchedules;
exports.updateSchedule = updateSchedule;
exports.deleteSchedule = deleteSchedule;
const prisma_1 = __importDefault(require("../config/prisma"));
const slot_generation_job_1 = require("../jobs/slot-generation.job");
const queue_1 = require("../config/queue");
/**
 * ✅ Get safe date (YYYY-MM-DD)
 */
function getTodayDate() {
    return new Date().toISOString().split("T")[0];
}
/**
 * ✅ Create or Update Schedule
 */
async function createSchedule(data) {
    // 🔍 Check if schedule already exists
    const existing = await prisma_1.default.schedule.findFirst({
        where: {
            doctorId: data.doctorId,
            dayOfWeek: data.dayOfWeek,
            deletedAt: null
        }
    });
    let schedule;
    if (existing) {
        // ✅ UPDATE
        schedule = await prisma_1.default.schedule.update({
            where: { id: existing.id },
            data
        });
    }
    else {
        // ✅ CREATE
        schedule = await prisma_1.default.schedule.create({
            data
        });
    }
    const today = new Date();
    /**
     * 🔥 FIX: Generate slots for next 30 days (ONLY matching weekday)
     */
    for (let i = 0; i < 30; i++) {
        const date = new Date();
        date.setDate(today.getDate() + i);
        const day = date.getDay();
        // ✅ Only generate for matching weekday
        if (day !== schedule.dayOfWeek)
            continue;
        const dateStr = date.toISOString().split("T")[0];
        await (0, slot_generation_job_1.generateDoctorSlots)({
            doctorId: schedule.doctorId,
            date: dateStr,
            startTime: String(schedule.startTime),
            endTime: String(schedule.endTime),
            duration: schedule.slotDuration || 15
        });
    }
    /**
     * 🔥 Async rebuild (recommended for consistency)
     */
    await queue_1.slotQueue.add("rebuild-doctor-slots", {
        doctorId: schedule.doctorId,
        date: getTodayDate()
    }, {
        attempts: 3,
        backoff: {
            type: "exponential",
            delay: 5000
        }
    });
    return schedule;
}
/**
 * ✅ Get all schedules of a doctor
 */
async function getDoctorSchedules(doctorId) {
    return prisma_1.default.schedule.findMany({
        where: {
            doctorId,
            deletedAt: null
        },
        orderBy: {
            dayOfWeek: "asc"
        }
    });
}
/**
 * ✅ Update Schedule
 */
async function updateSchedule(id, data) {
    const schedule = await prisma_1.default.schedule.update({
        where: { id },
        data
    });
    const today = new Date();
    /**
     * 🔥 FIX: Regenerate next 30 days (ONLY matching weekday)
     */
    for (let i = 0; i < 30; i++) {
        const date = new Date();
        date.setDate(today.getDate() + i);
        const day = date.getDay();
        if (day !== schedule.dayOfWeek)
            continue;
        const dateStr = date.toISOString().split("T")[0];
        await (0, slot_generation_job_1.generateDoctorSlots)({
            doctorId: schedule.doctorId,
            date: dateStr,
            startTime: String(schedule.startTime),
            endTime: String(schedule.endTime),
            duration: schedule.slotDuration || 15
        });
    }
    /**
     * 🔥 Background rebuild
     */
    await queue_1.slotQueue.add("rebuild-doctor-slots", {
        doctorId: schedule.doctorId,
        date: getTodayDate()
    }, {
        attempts: 3,
        backoff: {
            type: "exponential",
            delay: 5000
        }
    });
    return schedule;
}
/**
 * ✅ Delete Schedule (Soft Delete)
 */
async function deleteSchedule(id) {
    const schedule = await prisma_1.default.schedule.update({
        where: { id },
        data: {
            deletedAt: new Date(),
            isActive: false
        }
    });
    /**
     * 🔥 Rebuild slots after delete
     */
    await queue_1.slotQueue.add("rebuild-doctor-slots", {
        doctorId: schedule.doctorId,
        date: getTodayDate()
    }, {
        attempts: 3,
        backoff: {
            type: "exponential",
            delay: 5000
        }
    });
    return schedule;
}
