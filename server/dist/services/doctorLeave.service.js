"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.updateLeave = exports.deleteLeave = exports.getLeaves = exports.createLeave = void 0;
const prisma_1 = __importDefault(require("../config/prisma"));
const slot_rebuild_1 = require("./slot/slot.rebuild");
const notification_queue_1 = require("../queues/notification.queue");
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
/**
 * Maps incoming string values (e.g "Casual", "Sick") to strict Prisma Enums
 */
const mapLeaveType = (raw) => {
    if (!raw)
        return "PERSONAL";
    const upper = raw.toUpperCase();
    if (["VACATION", "SICK", "CONFERENCE", "EMERGENCY", "PERSONAL"].includes(upper)) {
        return upper;
    }
    // Soft mapping for synonymous words
    if (upper === "CASUAL")
        return "PERSONAL";
    if (upper === "MEDICAL")
        return "SICK";
    return "PERSONAL"; // Safe fallback
};
const createLeave = async (data) => {
    const leave = await prisma_1.default.doctorLeave.create({
        data: {
            doctorId: Number(data.doctorId),
            startDate: new Date(data.startDate),
            endDate: new Date(data.endDate),
            leaveType: data.leaveType ? mapLeaveType(data.leaveType) : undefined,
            reason: data.reason || data.description || undefined,
            isFullDay: data.isFullDay !== undefined ? Boolean(data.isFullDay) : true,
            startTime: data.startTime ? Number(data.startTime) : undefined,
            endTime: data.endTime ? Number(data.endTime) : undefined,
            status: "APPROVED"
        }
    });
    const startDate = new Date(leave.startDate);
    const endDate = new Date(leave.endDate);
    // Get the doctor's name for email
    const doctor = await prisma_1.default.doctor.findUnique({
        where: { id: leave.doctorId },
        select: { name: true }
    });
    /**
     * 1️⃣ Find and cancel overlapping appointments
     */
    const overlapping = await prisma_1.default.appointment.findMany({
        where: {
            doctorId: leave.doctorId,
            date: { gte: startDate, lte: endDate },
            status: { not: "CANCELLED" }
        },
        select: { id: true }
    });
    if (overlapping.length > 0) {
        await prisma_1.default.appointment.updateMany({
            where: { id: { in: overlapping.map(a => a.id) } },
            data: {
                status: "CANCELLED",
                cancellationReason: "Doctor on leave",
                cancelledAt: new Date()
            }
        });
        // 2️⃣ Email each affected patient (non-blocking)
        notifyAffectedPatients(overlapping.map(a => a.id), doctor?.name || "Doctor", "Doctor is on scheduled leave").catch(err => console.error("❌ Notify patients error:", err));
    }
    /**
     * 3️⃣ Rebuild slots
     */
    let date = new Date(startDate);
    while (date <= endDate) {
        await (0, slot_rebuild_1.rebuildDoctorSlots)(leave.doctorId, date.toISOString());
        date.setDate(date.getDate() + 1);
    }
    return leave;
};
exports.createLeave = createLeave;
const getLeaves = async (doctorId) => {
    return prisma_1.default.doctorLeave.findMany({
        where: {
            doctorId,
            deletedAt: null
        },
        orderBy: {
            startDate: "desc"
        }
    });
};
exports.getLeaves = getLeaves;
const deleteLeave = async (id) => {
    const leave = await prisma_1.default.doctorLeave.update({
        where: { id },
        data: {
            deletedAt: new Date()
        }
    });
    const startDate = new Date(leave.startDate);
    const endDate = new Date(leave.endDate);
    /**
     * Rebuild slots after leave removal
     */
    let date = new Date(startDate);
    while (date <= endDate) {
        await (0, slot_rebuild_1.rebuildDoctorSlots)(leave.doctorId, date.toISOString());
        date.setDate(date.getDate() + 1);
    }
    return leave;
};
exports.deleteLeave = deleteLeave;
const updateLeave = async (id, data) => {
    return await prisma_1.default.$transaction(async (tx) => {
        /**
         * 1️⃣ Get existing leave
         */
        const existingLeave = await tx.doctorLeave.findUnique({
            where: { id }
        });
        if (!existingLeave || existingLeave.deletedAt) {
            throw new Error("Leave not found");
        }
        const oldStart = new Date(existingLeave.startDate);
        const oldEnd = new Date(existingLeave.endDate);
        /**
         * 2️⃣ Rebuild OLD slots (restore availability)
         */
        let oldDate = new Date(oldStart);
        while (oldDate <= oldEnd) {
            await (0, slot_rebuild_1.rebuildDoctorSlots)(existingLeave.doctorId, oldDate.toISOString().split("T")[0]);
            oldDate.setDate(oldDate.getDate() + 1);
        }
        /**
         * 3️⃣ Update leave
         */
        const updatedLeave = await tx.doctorLeave.update({
            where: { id },
            data: {
                leaveType: data.leaveType ? mapLeaveType(data.leaveType) : undefined,
                startDate: data.startDate ? new Date(data.startDate) : undefined,
                endDate: data.endDate ? new Date(data.endDate) : undefined,
                reason: data.reason || data.description || undefined,
                isFullDay: data.isFullDay !== undefined ? Boolean(data.isFullDay) : undefined,
                startTime: data.startTime ? Number(data.startTime) : undefined,
                endTime: data.endTime ? Number(data.endTime) : undefined,
            }
        });
        const newStart = new Date(updatedLeave.startDate);
        const newEnd = new Date(updatedLeave.endDate);
        /**
         * 4️⃣ Cancel appointments in NEW range
         */
        await tx.appointment.updateMany({
            where: {
                doctorId: updatedLeave.doctorId,
                date: {
                    gte: newStart,
                    lte: newEnd
                },
                status: {
                    not: "CANCELLED"
                }
            },
            data: {
                status: "CANCELLED",
                cancellationReason: "Doctor on leave (updated)",
                cancelledAt: new Date()
            }
        });
        /**
         * 5️⃣ Rebuild NEW slots
         */
        let newDate = new Date(newStart);
        while (newDate <= newEnd) {
            await (0, slot_rebuild_1.rebuildDoctorSlots)(updatedLeave.doctorId, newDate.toISOString().split("T")[0]);
            newDate.setDate(newDate.getDate() + 1);
        }
        return updatedLeave;
    });
};
exports.updateLeave = updateLeave;
