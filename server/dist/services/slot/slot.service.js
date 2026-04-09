"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.releaseSlot = exports.reserveSlot = exports.getAvailableSlots = exports.fetchSlots = void 0;
const prisma_1 = __importDefault(require("../../config/prisma"));
const redis_1 = __importDefault(require("../../config/redis"));
const slot_calendar_1 = require("./slot.calendar");
const slot_cache_1 = require("./slot.cache");
const slot_read_model_1 = require("../../read-models/slot.read-model");
const outbox_service_1 = require("../outbox.service");
const events_1 = require("../../utils/events");
const slot_lock_1 = require("./slot.lock");
/**
 * Fetch ALL slots (used by /slots)
 */
const fetchSlots = async (doctorId, date) => {
    const startOfDay = new Date(date);
    startOfDay.setHours(0, 0, 0, 0);
    const endOfDay = new Date(date);
    endOfDay.setHours(23, 59, 59, 999);
    return prisma_1.default.slot.findMany({
        where: {
            doctorId,
            date: {
                gte: startOfDay,
                lte: endOfDay
            },
            deletedAt: null
        },
        orderBy: {
            startTime: "asc"
        }
    });
};
exports.fetchSlots = fetchSlots;
/**
 * Fetch ONLY available slots (used by booking UI)
 */
const getAvailableSlots = async ({ doctorId, department, date }) => {
    // --- Redis Read Segregation (Caching) ---
    const cacheKey = `api:slots:${doctorId || 'all'}:${department || 'all'}:${date}`;
    try {
        const cachedResponse = await redis_1.default.get(cacheKey);
        if (cachedResponse) {
            return JSON.parse(cachedResponse);
        }
    }
    catch (err) {
        console.error("Redis slot read error:", err);
    }
    const startOfDay = new Date(date);
    startOfDay.setHours(0, 0, 0, 0);
    const endOfDay = new Date(date);
    endOfDay.setHours(23, 59, 59, 999);
    const slots = await prisma_1.default.slot.findMany({
        where: {
            doctorId: doctorId || undefined,
            doctor: department
                ? {
                    department: {
                        slug: department
                    }
                }
                : undefined,
            date: {
                gte: startOfDay,
                lte: endOfDay
            },
            status: "AVAILABLE",
            deletedAt: null
        },
        include: {
            doctor: true
        },
        orderBy: {
            startTime: "asc"
        }
    });
    try {
        // Cache the result for 15 seconds. 
        // This allows massive read-scale while keeping staleness very low.
        // If a slot is booked within this window, the DB lock prevents double-booking.
        await redis_1.default.setex(cacheKey, 15, JSON.stringify(slots));
    }
    catch (err) {
        console.error("Redis slot write error:", err);
    }
    return slots;
};
exports.getAvailableSlots = getAvailableSlots;
/**
 * Reserve slot (with distributed lock)
 */
const reserveSlot = async (slotId, patientId) => {
    const lock = await (0, slot_lock_1.acquireSlotLock)(slotId);
    try {
        const existingSlot = await prisma_1.default.slot.findUnique({
            where: { id: slotId }
        });
        if (!existingSlot)
            throw new Error("Slot not found");
        if (existingSlot.deletedAt)
            throw new Error("Slot is deleted");
        // Handle expired reservation
        if (existingSlot.status === "RESERVED" &&
            existingSlot.reservedUntil &&
            existingSlot.reservedUntil.getTime() < Date.now()) {
            await prisma_1.default.slot.update({
                where: { id: slotId },
                data: {
                    status: "AVAILABLE",
                    reservedUntil: null
                }
            });
            existingSlot.status = "AVAILABLE";
        }
        if (existingSlot.status !== "AVAILABLE") {
            throw new Error("Slot not available");
        }
        const reservedUntil = new Date(Date.now() + 10 * 60 * 1000);
        const updatedSlot = await prisma_1.default.$transaction(async (tx) => {
            const slot = await tx.slot.update({
                where: { id: slotId },
                data: {
                    status: "RESERVED",
                    reservedUntil
                }
            });
            await (0, outbox_service_1.saveOutboxEvent)(tx, events_1.EVENTS.SLOT_RESERVED, {
                slotId: slot.id,
                doctorId: slot.doctorId,
                patientId
            });
            return slot;
        });
        const dateKey = updatedSlot.date.toISOString().split("T")[0];
        // Redis cleanup
        try {
            await (0, slot_calendar_1.removeSlotFromCalendar)(updatedSlot.doctorId, dateKey, String(updatedSlot.startTime));
        }
        catch (err) {
            console.error("Calendar cleanup error:", err);
        }
        try {
            await (0, slot_read_model_1.removeSlotFromReadModel)(updatedSlot.doctorId, dateKey, String(updatedSlot.startTime));
        }
        catch (err) {
            console.error("Read model cleanup error:", err);
        }
        try {
            await (0, slot_cache_1.deleteSlotsCache)(updatedSlot.doctorId, dateKey);
        }
        catch (err) {
            console.error("Cache cleanup error:", err);
        }
        return updatedSlot;
    }
    finally {
        await lock.release();
    }
};
exports.reserveSlot = reserveSlot;
/**
 * Release reserved slot
 */
const releaseSlot = async (slotId) => {
    const slot = await prisma_1.default.slot.findUnique({
        where: { id: slotId }
    });
    if (!slot)
        throw new Error("Slot not found");
    return prisma_1.default.slot.update({
        where: { id: slotId },
        data: {
            status: "AVAILABLE",
            reservedUntil: null
        }
    });
};
exports.releaseSlot = releaseSlot;
