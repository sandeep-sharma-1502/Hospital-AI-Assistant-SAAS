"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.deleteSlotsCache = exports.removeSlotFromCache = exports.getSlotsInRangeFromCache = exports.getSlotsFromCache = exports.addSlotToCache = void 0;
const redis_1 = __importDefault(require("../../config/redis"));
const time_utils_1 = require("../../utils/time.utils");
/**
 * 🔑 Redis key generator (consistent across app)
 */
const getKey = (doctorId, date) => {
    return `slots:${doctorId}:${date}`;
};
/**
 * Add slot to Redis sorted set
 */
const addSlotToCache = async (doctorId, date, startTime) => {
    const key = getKey(doctorId, date);
    try {
        const score = (0, time_utils_1.hhmmToMinutes)(startTime);
        if (isNaN(score)) {
            console.error("❌ Invalid startTime for Redis:", {
                doctorId,
                date,
                startTime
            });
            return;
        }
        await redis_1.default.zadd(key, score, // ✅ numeric score (minutes)
        startTime // ✅ "HH:mm"
        );
    }
    catch (error) {
        console.error("❌ Redis add slot error:", {
            doctorId,
            date,
            startTime,
            error
        });
    }
};
exports.addSlotToCache = addSlotToCache;
/**
 * Get all slots for doctor on a date
 */
const getSlotsFromCache = async (doctorId, date) => {
    const key = getKey(doctorId, date);
    try {
        const slots = await redis_1.default.zrange(key, 0, -1);
        return slots.length ? slots : null;
    }
    catch (error) {
        console.error("❌ Redis get slots error:", {
            doctorId,
            date,
            error
        });
        return null;
    }
};
exports.getSlotsFromCache = getSlotsFromCache;
/**
 * Get slots in time range (FAST Redis filtering)
 */
const getSlotsInRangeFromCache = async (doctorId, date, startTime, endTime) => {
    const key = getKey(doctorId, date);
    try {
        const min = (0, time_utils_1.hhmmToMinutes)(startTime);
        const max = (0, time_utils_1.hhmmToMinutes)(endTime);
        const slots = await redis_1.default.zrangebyscore(key, min, max);
        return slots.length ? slots : null;
    }
    catch (error) {
        console.error("❌ Redis range fetch error:", {
            doctorId,
            date,
            startTime,
            endTime,
            error
        });
        return null;
    }
};
exports.getSlotsInRangeFromCache = getSlotsInRangeFromCache;
/**
 * Remove specific slot
 */
const removeSlotFromCache = async (doctorId, date, startTime) => {
    const key = getKey(doctorId, date);
    try {
        await redis_1.default.zrem(key, startTime);
    }
    catch (error) {
        console.error("❌ Redis remove slot error:", {
            doctorId,
            date,
            startTime,
            error
        });
    }
};
exports.removeSlotFromCache = removeSlotFromCache;
/**
 * Delete all slots for doctor on a date
 */
const deleteSlotsCache = async (doctorId, date) => {
    const key = getKey(doctorId, date);
    try {
        await redis_1.default.del(key);
    }
    catch (error) {
        console.error("❌ Redis delete slots error:", {
            doctorId,
            date,
            error
        });
    }
};
exports.deleteSlotsCache = deleteSlotsCache;
