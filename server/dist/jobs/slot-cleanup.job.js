"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.cleanupExpiredSlots = void 0;
const prisma_1 = __importDefault(require("../config/prisma"));
const slot_cache_1 = require("../services/slot/slot.cache");
const cleanupExpiredSlots = async () => {
    const now = new Date();
    /**
     * Find expired reservations
     */
    const expiredSlots = await prisma_1.default.slot.findMany({
        where: {
            status: "RESERVED",
            reservedUntil: {
                lt: now
            }
        }
    });
    if (!expiredSlots.length) {
        return;
    }
    /**
     * Update slots in DB
     */
    await prisma_1.default.slot.updateMany({
        where: {
            id: {
                in: expiredSlots.map(s => s.id)
            }
        },
        data: {
            status: "AVAILABLE",
            reservedUntil: null
        }
    });
    /**
     * Restore slots back to Redis index
     */
    for (const slot of expiredSlots) {
        await (0, slot_cache_1.addSlotToCache)(slot.doctorId, slot.date.toISOString().split("T")[0], String(slot.startTime));
    }
    console.log(`Released ${expiredSlots.length} expired reserved slots`);
};
exports.cleanupExpiredSlots = cleanupExpiredSlots;
