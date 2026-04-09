"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.generateDoctorSlots = void 0;
const prisma_1 = __importDefault(require("../config/prisma"));
const slot_cache_1 = require("../services/slot/slot.cache");
const slot_read_model_1 = require("../read-models/slot.read-model");
const time_utils_1 = require("../utils/time.utils");
/**
 * 🔥 Convert "10:30" → 630
 */
function timeToMinutes(time) {
    const [hrs, mins] = time.split(":").map(Number);
    return hrs * 60 + mins;
}
/**
 * 🔥 Convert 630 → "10:30"
 */
function minutesToHHMM(minutes) {
    const hrs = Math.floor(minutes / 60);
    const mins = minutes % 60;
    return `${String(hrs).padStart(2, "0")}:${String(mins).padStart(2, "0")}`;
}
const generateDoctorSlots = async (data) => {
    const dateObj = new Date(data.date);
    // ✅ SAFE DATE (avoid timezone issues)
    const dateKey = dateObj.toISOString().split("T")[0];
    /**
     * 1️⃣ Check Doctor Leave
     */
    const leave = await prisma_1.default.doctorLeave.findFirst({
        where: {
            doctorId: data.doctorId,
            status: "APPROVED",
            startDate: { lte: dateObj },
            endDate: { gte: dateObj }
        }
    });
    if (leave) {
        console.log("Doctor on leave → skipping slot generation");
        return;
    }
    /**
     * 2️⃣ Fetch Doctor Blocks
     */
    const blocks = await prisma_1.default.doctorBlock.findMany({
        where: {
            doctorId: data.doctorId,
            date: dateObj,
            status: "ACTIVE"
        }
    });
    /**
     * 3️⃣ Fetch Schedule (FIXED with dayOfWeek ✅)
     */
    const dayOfWeek = dateObj.getDay();
    const schedule = await prisma_1.default.schedule.findFirst({
        where: {
            doctorId: data.doctorId,
            dayOfWeek,
            isActive: true
        }
    });
    /**
     * 4️⃣ Generate raw slots ("10:00")
     */
    const slots = (0, time_utils_1.generateSlots)(data.startTime, data.endTime, data.duration);
    console.log("Generated Slots:", slots);
    const validSlots = [];
    for (const slot of slots) {
        const start = slot.start; // "10:00"
        const end = slot.end; // "10:15"
        const startMinutes = timeToMinutes(start);
        const endMinutes = timeToMinutes(end);
        /**
         * 5️⃣ Skip Lunch Break
         */
        if (schedule?.lunchStart &&
            schedule?.lunchEnd &&
            startMinutes >= schedule.lunchStart &&
            startMinutes < schedule.lunchEnd) {
            continue;
        }
        /**
         * 6️⃣ Skip Doctor Blocks
         */
        const blocked = blocks.some((block) => startMinutes >= block.startTime &&
            startMinutes < block.endTime);
        if (blocked)
            continue;
        /**
         * 7️⃣ Add valid slot (DB uses minutes)
         */
        validSlots.push({
            doctorId: data.doctorId,
            date: dateObj,
            startTime: startMinutes,
            endTime: endMinutes,
            duration: data.duration,
            status: "AVAILABLE"
        });
    }
    /**
     * 8️⃣ Bulk Insert
     */
    if (validSlots.length) {
        await prisma_1.default.slot.createMany({
            data: validSlots,
            skipDuplicates: true
        });
    }
    /**
     * 9️⃣ Fetch created slots
     */
    const createdSlots = await prisma_1.default.slot.findMany({
        where: {
            doctorId: data.doctorId,
            date: dateObj
        },
        select: {
            startTime: true
        }
    });
    /**
     * 🔟 Update Redis + Read Model (FIXED ✅)
     */
    await Promise.all(createdSlots.map(async (slot) => {
        const timeStr = minutesToHHMM(slot.startTime);
        // ✅ Cache (score = minutes, value = "HH:mm")
        await (0, slot_cache_1.addSlotToCache)(data.doctorId, dateKey, timeStr);
        // ✅ Read Model (same format)
        await (0, slot_read_model_1.addSlotToReadModel)(data.doctorId, dateKey, timeStr);
    }));
    console.log(`✅ ${validSlots.length} slots created`);
};
exports.generateDoctorSlots = generateDoctorSlots;
