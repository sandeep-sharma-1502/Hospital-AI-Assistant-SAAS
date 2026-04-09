"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.getCalendarSlots = exports.removeSlotFromCalendar = exports.addSlotToCalendar = void 0;
const redis_1 = __importDefault(require("../../config/redis"));
/**
 * Convert date → YYYY-MM-DD safely (avoid timezone issues)
 */
const formatDate = (date) => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
};
/**
 * Redis key format
 */
const getKey = (doctorId) => {
    return `slots:doctor:${doctorId}`;
};
/**
 * Add slot startTime to Redis calendar
 */
const addSlotToCalendar = async (doctorId, date, startTime) => {
    try {
        const key = getKey(doctorId);
        const score = Number(startTime);
        const pipeline = redis_1.default.pipeline();
        pipeline.zadd(key, score, String(startTime));
        /**
         * expire after 40 days
         */
        pipeline.expire(key, 60 * 60 * 24 * 40);
        await pipeline.exec();
    }
    catch (error) {
        console.error("Redis add slot error:", error);
    }
};
exports.addSlotToCalendar = addSlotToCalendar;
/**
 * Remove slot from Redis calendar
 */
const removeSlotFromCalendar = async (doctorId, date, startTime) => {
    try {
        const key = getKey(doctorId);
        await redis_1.default.zrem(key, startTime);
    }
    catch (error) {
        console.error("Redis remove slot error:", error);
    }
};
exports.removeSlotFromCalendar = removeSlotFromCalendar;
/**
 * Fetch available slot startTimes from Redis
 */
const getCalendarSlots = async (doctorId, date) => {
    try {
        const key = getKey(doctorId);
        const result = await redis_1.default.zrange(key, 0, -1);
        if (!result || result.length === 0) {
            return [];
        }
        return result;
    }
    catch (error) {
        console.error("Redis get slots error:", error);
        return [];
    }
};
exports.getCalendarSlots = getCalendarSlots;
