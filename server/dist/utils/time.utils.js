"use strict";
/**
 * 🧠 Time Utilities (SINGLE SOURCE OF TRUTH)
 * -----------------------------------------
 * ✔ DB uses minutes (number)
 * ✔ Redis score uses minutes
 * ✔ UI/API uses "HH:mm"
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.minutesToHHMM = minutesToHHMM;
exports.hhmmToMinutes = hhmmToMinutes;
exports.normalizeToMinutes = normalizeToMinutes;
exports.minutesToDate = minutesToDate;
exports.generateSlots = generateSlots;
exports.isTimeInRange = isTimeInRange;
/**
 * Convert minutes → "HH:mm"
 */
function minutesToHHMM(minutes) {
    if (minutes < 0 || minutes >= 1440) {
        throw new Error(`Invalid minutes value: ${minutes}`);
    }
    const hrs = Math.floor(minutes / 60);
    const mins = minutes % 60;
    return `${String(hrs).padStart(2, "0")}:${String(mins).padStart(2, "0")}`;
}
/**
 * Convert "HH:mm" → minutes
 */
function hhmmToMinutes(time) {
    if (!time || typeof time !== "string") {
        throw new Error(`Invalid time input: ${time}`);
    }
    const parts = time.split(":");
    if (parts.length !== 2) {
        throw new Error(`Invalid time format: ${time}`);
    }
    const [h, m] = parts.map(Number);
    if (isNaN(h) ||
        isNaN(m) ||
        h < 0 || h > 23 ||
        m < 0 || m > 59) {
        throw new Error(`Invalid time value: ${time}`);
    }
    return h * 60 + m;
}
/**
 * Normalize input → always minutes
 */
function normalizeToMinutes(value) {
    if (typeof value === "number") {
        if (value < 0 || value >= 1440) {
            throw new Error(`Invalid minutes value: ${value}`);
        }
        return value;
    }
    return hhmmToMinutes(value);
}
/**
 * Convert minutes → Date (for advanced use if needed)
 */
function minutesToDate(minutes) {
    const hrs = Math.floor(minutes / 60);
    const mins = minutes % 60;
    const date = new Date();
    date.setHours(hrs, mins, 0, 0);
    return date;
}
/**
 * ✅ Generate slots (FAST + SAFE + NO Date object loop)
 */
function generateSlots(start, end, duration) {
    const slots = [];
    const startMinutes = normalizeToMinutes(start);
    const endMinutes = normalizeToMinutes(end);
    if (startMinutes >= endMinutes) {
        throw new Error("Start time must be less than end time");
    }
    if (duration <= 0 || duration > 720) {
        throw new Error("Invalid slot duration");
    }
    let current = startMinutes;
    while (current + duration <= endMinutes) {
        const slotStart = current;
        const slotEnd = current + duration;
        slots.push({
            start: minutesToHHMM(slotStart),
            end: minutesToHHMM(slotEnd)
        });
        current += duration;
    }
    return slots;
}
/**
 * Check if time falls within range
 */
function isTimeInRange(time, start, end) {
    return time >= start && time < end;
}
