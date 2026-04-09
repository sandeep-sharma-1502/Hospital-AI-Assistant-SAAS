"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.updateAppointment = exports.rescheduleAppointment = exports.cancelAppointment = exports.bookAppointment = exports.getAppointmentById = exports.getAppointments = void 0;
const prisma_1 = __importDefault(require("../config/prisma"));
const slot_lock_1 = require("./slot/slot.lock");
const slot_calendar_1 = require("./slot/slot.calendar");
const slot_read_model_1 = require("../read-models/slot.read-model");
const notification_queue_1 = require("../queues/notification.queue");
const event_bus_1 = require("../lib/event-bus");
const events_1 = require("../utils/events");
const payment_service_1 = require("./payment.service");
/**
 * GET ALL APPOINTMENTS
 */
const getAppointments = async (query) => {
    const { doctorId, patientId, date, status, page, limit } = query;
    const pageNum = Number(page) || 1;
    const limitNum = Number(limit) || 10;
    const skip = (pageNum - 1) * limitNum;
    const where = {
        deletedAt: null
    };
    if (doctorId)
        where.doctorId = Number(doctorId);
    if (patientId)
        where.patientId = Number(patientId);
    if (status && status !== 'All')
        where.status = status.toUpperCase();
    if (date) {
        where.date = new Date(date);
    }
    const [appointments, total] = await Promise.all([
        prisma_1.default.appointment.findMany({
            where,
            include: {
                doctor: true,
                patient: true,
                slot: true
            },
            orderBy: {
                date: "desc"
            },
            skip,
            take: limitNum
        }),
        prisma_1.default.appointment.count({ where })
    ]);
    return {
        appointments,
        meta: {
            total,
            page: pageNum,
            limit: limitNum,
            totalPages: Math.ceil(total / limitNum)
        }
    };
};
exports.getAppointments = getAppointments;
/**
 * GET APPOINTMENT BY ID
 */
const getAppointmentById = async (id) => {
    const appointment = await prisma_1.default.appointment.findUnique({
        where: { id },
        include: {
            doctor: true,
            patient: true,
            slot: true
        }
    });
    if (!appointment) {
        throw new Error("Appointment not found");
    }
    return appointment;
};
exports.getAppointmentById = getAppointmentById;
/**
 * BOOK APPOINTMENT
 */
const bookAppointment = async (data) => {
    if (!data.slotId || !data.patientId) {
        throw new Error("slotId and patientId are required");
    }
    const mode = data.mode || "DIRECT"; // ✅ default
    const lock = await (0, slot_lock_1.acquireSlotLock)(data.slotId);
    try {
        let rzpOrder = null;
        let amount = 500;
        const appointmentAndPaymentResult = await prisma_1.default.$transaction(async (tx) => {
            const slot = await tx.slot.findUnique({
                where: { id: data.slotId },
                include: { doctor: true }
            });
            if (!slot) {
                throw new Error("Slot not found");
            }
            if (slot.deletedAt) {
                throw new Error("Slot is deleted");
            }
            const patient = await tx.patient.findUnique({
                where: { id: data.patientId }
            });
            if (!patient) {
                throw new Error("Patient not found");
            }
            amount = slot.doctor.consultationFee || 500;
            /**
             * 🔥 MODE BASED LOGIC (NEW)
             */
            if (mode === "DIRECT") {
                // ✅ Admin / AI flow
                if (slot.status !== "AVAILABLE") {
                    throw new Error("Slot not available");
                }
            }
            else {
                // 💳 Payment flow
                if (slot.status !== "RESERVED") {
                    throw new Error("Slot is not reserved");
                }
                if (slot.reservedUntil &&
                    slot.reservedUntil.getTime() < Date.now()) {
                    await tx.slot.update({
                        where: { id: slot.id },
                        data: {
                            status: "AVAILABLE",
                            reservedUntil: null,
                        }
                    });
                    throw new Error("Slot reservation expired");
                }
            }
            const existingAppointment = await tx.appointment.findUnique({
                where: { slotId: slot.id }
            });
            if (existingAppointment) {
                throw new Error("Appointment already exists");
            }
            // If payment mode, we need the order Id FIRST (created above? No, external API shouldn't block transactions)
            // But we must create the DB record. We will do it outside or inside. Rapid API call inside TX is okay if it's super fast, 
            // but to be safe we should pre-create it or post-create it. Let's pre-create it before the transaction starts if possible.
            // Wait, we need the appointment ID to create the receipt ID. Let's just create an appointment first.
            const appointment = await tx.appointment.create({
                data: {
                    doctorId: slot.doctorId,
                    slotId: slot.id,
                    patientId: data.patientId,
                    date: slot.date,
                    startTime: slot.startTime,
                    endTime: slot.endTime,
                    bookedBy: data.source,
                    status: mode === "PAYMENT" ? "PENDING" : "CONFIRMED",
                    paymentStatus: mode === "PAYMENT" ? "PENDING" : null,
                    paymentAmount: mode === "PAYMENT" ? amount : null,
                }
            });
            if (mode === "DIRECT") {
                await tx.slot.update({
                    where: { id: slot.id },
                    data: {
                        status: "BOOKED",
                        reservedUntil: null,
                    }
                });
            }
            else {
                // Keep it RESERVED until payment webhook hits
                await tx.slot.update({
                    where: { id: slot.id },
                    data: {
                        reservedUntil: new Date(Date.now() + 15 * 60 * 1000) // Extend lock for 15 mins for payment
                    }
                });
            }
            return appointment;
        });
        // Now if mode is PAYMENT, create razorpay order OUTSIDE the main slot transaction
        let paymentData = null;
        if (mode === "PAYMENT") {
            rzpOrder = await (0, payment_service_1.createRazorpayOrder)(amount, `apt_${appointmentAndPaymentResult.id}`);
            paymentData = await prisma_1.default.payment.create({
                data: {
                    appointmentId: appointmentAndPaymentResult.id,
                    patientId: data.patientId,
                    amount,
                    razorpayOrderId: rzpOrder.id,
                    status: "PENDING"
                }
            });
        }
        const appointment = appointmentAndPaymentResult;
        await (0, slot_calendar_1.removeSlotFromCalendar)(appointment.doctorId, appointment.date, String(appointment.startTime));
        const dateKey = appointment.date.toISOString().split("T")[0];
        await (0, slot_read_model_1.removeSlotFromReadModel)(appointment.doctorId, dateKey, String(appointment.startTime));
        try {
            await (0, event_bus_1.publishEvent)(events_1.EVENTS.APPOINTMENT_CREATED, {
                appointmentId: appointment.id,
                patientId: appointment.patientId,
                doctorId: appointment.doctorId
            });
        }
        catch (err) {
            console.error("Failed to emit appointment event", err);
        }
        try {
            // Convert integer minutes from midnight to a Date for the reminder
            const minutesSinceMidnight = appointment.startTime;
            const apptDate = new Date(appointment.date);
            apptDate.setHours(Math.floor(minutesSinceMidnight / 60), minutesSinceMidnight % 60, 0, 0);
            const appointmentTime = apptDate;
            const reminderTime = new Date(appointmentTime.getTime() - 30 * 60 * 1000);
            const delay = reminderTime.getTime() - Date.now();
            if (delay > 0) {
                await notification_queue_1.notificationQueue.add("sendReminder", { appointmentId: appointment.id }, { delay });
            }
        }
        catch (err) {
            console.error("Failed to schedule reminder", err);
        }
        return {
            appointment,
            paymentOrder: rzpOrder
        };
    }
    catch (error) {
        console.error("Appointment booking failed:", error);
        throw error;
    }
    finally {
        try {
            await lock.release();
        }
        catch (err) {
            console.error("Failed to release slot lock", err);
        }
    }
};
exports.bookAppointment = bookAppointment;
/**
 * CANCEL APPOINTMENT
 */
const cancelAppointment = async (appointmentId) => {
    const appointment = await prisma_1.default.appointment.findUnique({
        where: { id: appointmentId },
        include: { slot: true }
    });
    if (!appointment) {
        throw new Error("Appointment not found");
    }
    if (appointment.status === "CANCELLED") {
        throw new Error("Appointment already cancelled");
    }
    const lock = await (0, slot_lock_1.acquireSlotLock)(appointment.slotId);
    try {
        await prisma_1.default.$transaction(async (tx) => {
            await tx.appointment.update({
                where: { id: appointmentId },
                data: {
                    status: "CANCELLED",
                    cancelledAt: new Date()
                }
            });
            await tx.slot.update({
                where: { id: appointment.slotId },
                data: {
                    status: "AVAILABLE"
                }
            });
        });
        await (0, slot_calendar_1.addSlotToCalendar)(appointment.doctorId, appointment.date, String(appointment.startTime));
        const dateKey = appointment.date.toISOString().split("T")[0];
        await (0, slot_read_model_1.addSlotToReadModel)(appointment.doctorId, dateKey, String(appointment.startTime));
        await (0, event_bus_1.publishEvent)(events_1.EVENTS.APPOINTMENT_CANCELLED, {
            appointmentId: appointment.id,
            patientId: appointment.patientId,
            doctorId: appointment.doctorId
        });
    }
    finally {
        await lock.release();
    }
};
exports.cancelAppointment = cancelAppointment;
/**
 * RESCHEDULE APPOINTMENT
 */
const rescheduleAppointment = async (appointmentId, newSlotId) => {
    const oldAppointment = await prisma_1.default.appointment.findUnique({
        where: { id: appointmentId },
        include: { slot: true }
    });
    if (!oldAppointment) {
        throw new Error("Appointment not found");
    }
    if (oldAppointment.status === "CANCELLED") {
        throw new Error("Appointment already cancelled");
    }
    const lock = await (0, slot_lock_1.acquireSlotLock)(newSlotId);
    try {
        const result = await prisma_1.default.$transaction(async (tx) => {
            const newSlot = await tx.slot.findUnique({
                where: { id: newSlotId }
            });
            if (!newSlot) {
                throw new Error("New slot not found");
            }
            if (newSlot.status !== "AVAILABLE") {
                throw new Error("New slot not available");
            }
            await tx.appointment.update({
                where: { id: appointmentId },
                data: {
                    status: "CANCELLED",
                    cancelledAt: new Date()
                }
            });
            await tx.slot.update({
                where: { id: oldAppointment.slotId },
                data: { status: "AVAILABLE" }
            });
            const newAppointment = await tx.appointment.create({
                data: {
                    doctorId: newSlot.doctorId,
                    slotId: newSlot.id,
                    patientId: oldAppointment.patientId,
                    date: newSlot.date,
                    startTime: newSlot.startTime,
                    endTime: newSlot.endTime,
                    bookedBy: oldAppointment.bookedBy,
                    rescheduledFromId: oldAppointment.id,
                    status: "CONFIRMED"
                }
            });
            await tx.slot.update({
                where: { id: newSlot.id },
                data: { status: "BOOKED" }
            });
            return newAppointment;
        });
        await (0, slot_calendar_1.removeSlotFromCalendar)(result.doctorId, result.date, String(result.startTime));
        await (0, event_bus_1.publishEvent)(events_1.EVENTS.APPOINTMENT_RESCHEDULED, {
            oldAppointmentId: appointmentId,
            newAppointmentId: result.id
        });
        return result;
    }
    finally {
        await lock.release();
    }
};
exports.rescheduleAppointment = rescheduleAppointment;
/**
 * UPDATE APPOINTMENT (Admin)
 */
const updateAppointment = async (id, data) => {
    const appointment = await prisma_1.default.appointment.findUnique({
        where: { id },
    });
    if (!appointment) {
        throw new Error("Appointment not found");
    }
    // If marked as cancelled via dropdown, execute the dedicated cancel flow
    if (data.status === "CANCELLED" && appointment.status !== "CANCELLED") {
        // We should ideally call the cancel logic, or omit it from the payload
        // but the frontend handles cancel via a separate "X" button.
        throw new Error("Cannot cancel via update endpoint. Use the abort function.");
    }
    return prisma_1.default.appointment.update({
        where: { id },
        data,
        include: {
            doctor: true,
            patient: true,
            slot: true
        }
    });
};
exports.updateAppointment = updateAppointment;
