"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.deleteDoctorBlock = exports.updateDoctorBlock = exports.createDoctorBlock = exports.getDoctorBlocks = void 0;
const prisma_1 = __importDefault(require("../config/prisma"));
const slot_rebuild_1 = require("./slot/slot.rebuild");
const notification_queue_1 = require("../queues/notification.queue");
const getDoctorBlocks = async (doctorId) => {
    return prisma_1.default.doctorBlock.findMany({
        where: {
            doctorId,
            deletedAt: null
        },
        orderBy: {
            date: "desc"
        }
    });
};
exports.getDoctorBlocks = getDoctorBlocks;
/**
 * Extracts the "HH:mm" section from "YYYY-MM-DDTHH:mm" and converts to minutes.
 */
function timeToMinutes(dateTimeRaw) {
    if (!dateTimeRaw || !dateTimeRaw.includes("T"))
        return 0;
    const timePart = dateTimeRaw.split("T")[1]; // "10:30"
    if (!timePart)
        return 0;
    const [hrs, mins] = timePart.split(":").map(Number);
    return (hrs * 60) + mins;
}
/**
 * Queues cancellation email notifications for affected appointments
 */
async function notifyAffectedPatients(affectedIds, doctorName, reason) {
    for (const id of affectedIds) {
        const appointment = await prisma_1.default.appointment.findUnique({
            where: { id },
            select: { patientId: true }
        });
        if (appointment?.patientId) {
            await notification_queue_1.notificationQueue.add("send-cancel-notification", {
                appointmentId: id,
                patientId: appointment.patientId,
                doctorName,
                cancellationReason: reason
            });
        }
    }
}
const createDoctorBlock = async (data) => {
    const block = await prisma_1.default.doctorBlock.create({
        data: {
            doctorId: Number(data.doctorId),
            reason: data.reason,
            date: new Date(data.startTime.split("T")[0] + "T00:00:00.000Z"),
            startTime: timeToMinutes(data.startTime),
            endTime: timeToMinutes(data.endTime),
            blockType: (() => {
                const valid = ["MEETING", "SURGERY", "ADMIN", "PERSONAL", "EMERGENCY"];
                const t = String(data.blockType || "");
                return (valid.includes(t) ? t : "ADMIN");
            })(),
            isFullDay: false,
            status: "ACTIVE"
        }
    });
    const dateObj = new Date(block.date);
    // Get the doctor's name for email
    const doctor = await prisma_1.default.doctor.findUnique({
        where: { id: block.doctorId },
        select: { name: true }
    });
    /**
     * 1️⃣ Find overlapping appointments
     */
    const overlapping = await prisma_1.default.appointment.findMany({
        where: {
            doctorId: block.doctorId,
            date: dateObj,
            startTime: { lt: block.endTime },
            endTime: { gt: block.startTime },
            status: { not: "CANCELLED" }
        },
        select: { id: true }
    });
    /**
     * 2️⃣ Cancel them all
     */
    if (overlapping.length > 0) {
        await prisma_1.default.appointment.updateMany({
            where: { id: { in: overlapping.map(a => a.id) } },
            data: {
                status: "CANCELLED",
                cancellationReason: `Doctor schedule administratively blocked: ${block.reason || 'Manual Block'}`,
                cancelledAt: new Date()
            }
        });
        // 3️⃣ Email each affected patient (non-blocking)
        notifyAffectedPatients(overlapping.map(a => a.id), doctor?.name || "Doctor", block.reason || "Administrative schedule change").catch(err => console.error("❌ Notify patients error:", err));
    }
    /**
     * 4️⃣ Rebuild slots for that date
     */
    await (0, slot_rebuild_1.rebuildDoctorSlots)(block.doctorId, block.date.toISOString());
    return block;
};
exports.createDoctorBlock = createDoctorBlock;
const updateDoctorBlock = async (id, data) => {
    // Get existing block BEFORE update (to know old date)
    const existing = await prisma_1.default.doctorBlock.findUnique({ where: { id } });
    const block = await prisma_1.default.doctorBlock.update({
        where: { id },
        data: {
            reason: data.reason !== undefined ? data.reason : undefined,
            date: data.startTime ? new Date(data.startTime.split("T")[0] + "T00:00:00.000Z") : undefined,
            startTime: data.startTime ? timeToMinutes(data.startTime) : undefined,
            endTime: data.endTime ? timeToMinutes(data.endTime) : undefined,
        }
    });
    // Get the doctor's name for email
    const doctor = await prisma_1.default.doctor.findUnique({
        where: { id: block.doctorId },
        select: { name: true }
    });
    /**
     * 1️⃣ Find and cancel overlapping appointments in NEW block window
     */
    const overlapping = await prisma_1.default.appointment.findMany({
        where: {
            doctorId: block.doctorId,
            date: new Date(block.date),
            startTime: { lt: block.endTime },
            endTime: { gt: block.startTime },
            status: { not: "CANCELLED" }
        },
        select: { id: true }
    });
    if (overlapping.length > 0) {
        await prisma_1.default.appointment.updateMany({
            where: { id: { in: overlapping.map(a => a.id) } },
            data: {
                status: "CANCELLED",
                cancellationReason: `Doctor schedule updated/blocked: ${block.reason || 'Administrative Block'}`,
                cancelledAt: new Date()
            }
        });
        notifyAffectedPatients(overlapping.map(a => a.id), doctor?.name || "Doctor", block.reason || "Administrative schedule change").catch(err => console.error("❌ Notify patients error:", err));
    }
    /**
     * 2️⃣ Rebuild OLD date's slots (if date changed, restore availability for old date)
     */
    if (existing && existing.date.toISOString() !== block.date.toISOString()) {
        await (0, slot_rebuild_1.rebuildDoctorSlots)(block.doctorId, existing.date.toISOString());
    }
    /**
     * 3️⃣ Rebuild NEW date's slots
     */
    await (0, slot_rebuild_1.rebuildDoctorSlots)(block.doctorId, block.date.toISOString());
    return block;
};
exports.updateDoctorBlock = updateDoctorBlock;
const deleteDoctorBlock = async (id) => {
    const block = await prisma_1.default.doctorBlock.update({
        where: { id },
        data: {
            deletedAt: new Date()
        }
    });
    await (0, slot_rebuild_1.rebuildDoctorSlots)(block.doctorId, block.date.toISOString());
    return block;
};
exports.deleteDoctorBlock = deleteDoctorBlock;
