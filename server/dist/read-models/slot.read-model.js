"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.findSlotsInRange = exports.findSlotsFromReadModel = exports.removeSlotFromReadModel = exports.addSlotToReadModel = void 0;
const redis_1 = __importDefault(require("../config/redis"));
const time_utils_1 = require("../utils/time.utils");
/**
 * 🔑 Redis key generator (single source of truth)
 */
const getKey = (doctorId, date) => {
    return `slots:${doctorId}:${date}`;
};
/**
 * Add slot to Redis read model
 * Sorted by time (minutes)
 */
const addSlotToReadModel = async (doctorId, date, startTime) => {
    const key = getKey(doctorId, date);
    try {
        const score = (0, time_utils_1.hhmmToMinutes)(startTime); // ✅ always numeric
        await redis_1.default.zadd(key, score, // sorting
        startTime // "HH:mm"
        );
    }
    catch (error) {
        console.error("❌ addSlotToReadModel error:", {
            doctorId,
            date,
            startTime,
            error
        });
    }
};
exports.addSlotToReadModel = addSlotToReadModel;
/**
 * Remove slot from Redis read model
 */
const removeSlotFromReadModel = async (doctorId, date, startTime) => {
    const key = getKey(doctorId, date);
    try {
        await redis_1.default.zrem(key, startTime);
    }
    catch (error) {
        console.error("❌ removeSlotFromReadModel error:", {
            doctorId,
            date,
            startTime,
            error
        });
    }
};
exports.removeSlotFromReadModel = removeSlotFromReadModel;
/**
 * Get all slots for a doctor on a date
 */
const findSlotsFromReadModel = async (doctorId, date) => {
    const key = getKey(doctorId, date);
    try {
        const slots = await redis_1.default.zrange(key, 0, -1);
        return slots ?? [];
    }
    catch (error) {
        console.error("❌ findSlotsFromReadModel error:", {
            doctorId,
            date,
            error
        });
        return [];
    }
};
exports.findSlotsFromReadModel = findSlotsFromReadModel;
/**
 * Get slots within time range (FAST filtering in Redis)
 */
const findSlotsInRange = async (doctorId, date, startTime, endTime) => {
    const key = getKey(doctorId, date);
    try {
        const min = (0, time_utils_1.hhmmToMinutes)(startTime);
        const max = (0, time_utils_1.hhmmToMinutes)(endTime);
        const slots = await redis_1.default.zrangebyscore(key, min, max);
        return slots ?? [];
    }
    catch (error) {
        console.error("❌ findSlotsInRange error:", {
            doctorId,
            date,
            startTime,
            endTime,
            error
        });
        return [];
    }
};
exports.findSlotsInRange = findSlotsInRange;
