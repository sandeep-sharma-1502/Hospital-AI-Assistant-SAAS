"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.findRankedSlotsForAI = void 0;
const prisma_1 = __importDefault(require("../../config/prisma"));
const slot_read_model_1 = require("../../read-models/slot.read-model");
const findRankedSlotsForAI = async (input) => {
    /**
     * Step 1: find doctors in department
     */
    const doctors = await prisma_1.default.doctor.findMany({
        where: {
            department: { slug: input.departmentSlug },
            deletedAt: null
        },
        select: {
            id: true,
            name: true,
            experienceYears: true
        }
    });
    const rankedResults = [];
    /**
     * Step 2: lookup slots from Redis read model
     */
    for (const doctor of doctors) {
        const allSlots = await (0, slot_read_model_1.findSlotsFromReadModel)(doctor.id, input.date);
        /**
         * Filter slots within requested time window
         */
        const slots = allSlots.filter((time) => time >= input.startTime &&
            time <= input.endTime);
        if (!slots.length)
            continue;
        /**
         * Earliest slot priority
         */
        const earliestSlot = slots[0];
        const slotTimestamp = Date.parse(`${input.date}T${earliestSlot}`);
        const slotPriority = 1000000000000 - slotTimestamp;
        /**
         * Ranking score
         */
        const score = slotPriority * 0.000001 +
            (doctor.experienceYears ?? 0) * 5;
        rankedResults.push({
            doctorId: doctor.id,
            doctorName: doctor.name,
            experience: doctor.experienceYears ?? 0,
            slots,
            score
        });
    }
    /**
     * Step 3: sort doctors by score
     */
    rankedResults.sort((a, b) => b.score - a.score);
    /**
     * Step 4: return top 10
     */
    return rankedResults.slice(0, 10);
};
exports.findRankedSlotsForAI = findRankedSlotsForAI;
