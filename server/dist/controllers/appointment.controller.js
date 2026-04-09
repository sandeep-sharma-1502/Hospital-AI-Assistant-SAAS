"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.checkBookingStatus = exports.updateAppointment = exports.rescheduleAppointment = exports.cancelAppointment = exports.getAppointmentById = exports.getAppointments = exports.createAppointment = void 0;
const appointmentService = __importStar(require("../services/appointment.service"));
const queue_1 = require("../config/queue");
const redis_1 = __importDefault(require("../config/redis"));
/**
 * Create Appointment
 * POST /appointments
 */
const createAppointment = async (req, res) => {
    try {
        const { slotId, patientId: bodyPatientId, mode = "DIRECT", // DIRECT | PAYMENT
        source = "PATIENT" // ADMIN | PATIENT | AI
         } = req.body;
        /**
         * 🔥 Decide patientId dynamically
         */
        const authUserId = req.user?.id;
        let patientId;
        if (source === "PATIENT") {
            patientId = authUserId;
        }
        else {
            patientId = bodyPatientId;
        }
        /**
         * ❌ Validations
         */
        if (!slotId) {
            return res.status(400).json({
                success: false,
                message: "slotId is required"
            });
        }
        if (!patientId) {
            return res.status(400).json({
                success: false,
                message: "patientId is required"
            });
        }
        /**
         * 🚀 Enqueue the booking job for asynchronous processing
         */
        const job = await queue_1.bookingQueue.add("process-booking", {
            slotId: Number(slotId),
            patientId: Number(patientId),
            mode,
            source
        });
        return res.status(202).json({
            success: true,
            data: { status: "QUEUED", trackingId: job.id },
            message: "Booking request queued"
        });
    }
    catch (error) {
        console.error("Create appointment error:", error);
        return res.status(400).json({
            success: false,
            message: error.message
        });
    }
};
exports.createAppointment = createAppointment;
/**
 * Get Appointments
 * GET /appointments
 */
const getAppointments = async (req, res) => {
    try {
        const appointments = await appointmentService.getAppointments(req.query);
        return res.json({
            success: true,
            data: appointments
        });
    }
    catch (error) {
        console.error("Get appointments error:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to fetch appointments"
        });
    }
};
exports.getAppointments = getAppointments;
/**
 * Get Appointment by ID
 * GET /appointments/:id
 */
const getAppointmentById = async (req, res) => {
    try {
        const id = Number(req.params.id);
        if (!id) {
            return res.status(400).json({
                success: false,
                message: "Invalid appointment id"
            });
        }
        const appointment = await appointmentService.getAppointmentById(id);
        return res.json({
            success: true,
            data: appointment
        });
    }
    catch (error) {
        console.error("Get appointment error:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to fetch appointment"
        });
    }
};
exports.getAppointmentById = getAppointmentById;
/**
 * Cancel Appointment
 * POST /appointments/:id/cancel
 */
const cancelAppointment = async (req, res) => {
    try {
        const id = Number(req.params.id);
        if (!id) {
            return res.status(400).json({
                success: false,
                message: "Invalid appointment id"
            });
        }
        await appointmentService.cancelAppointment(id);
        return res.json({
            success: true,
            message: "Appointment cancelled successfully"
        });
    }
    catch (error) {
        console.error("Cancel appointment error:", error);
        return res.status(400).json({
            success: false,
            message: error.message
        });
    }
};
exports.cancelAppointment = cancelAppointment;
const rescheduleAppointment = async (req, res) => {
    try {
        const appointmentId = Number(req.params.id);
        const { newSlotId } = req.body;
        if (!appointmentId || !newSlotId) {
            return res.status(400).json({
                success: false,
                message: "appointmentId and newSlotId required"
            });
        }
        const appointment = await appointmentService.rescheduleAppointment(appointmentId, newSlotId);
        return res.json({
            success: true,
            data: appointment
        });
    }
    catch (error) {
        console.error("Reschedule error:", error);
        return res.status(400).json({
            success: false,
            message: error.message
        });
    }
};
exports.rescheduleAppointment = rescheduleAppointment;
/**
 * Update Appointment
 * PATCH /appointments/:id
 */
const updateAppointment = async (req, res) => {
    try {
        const id = Number(req.params.id);
        const data = req.body;
        if (!id) {
            return res.status(400).json({
                success: false,
                message: "Invalid appointment id"
            });
        }
        const appointment = await appointmentService.updateAppointment(id, data);
        return res.json({
            success: true,
            data: appointment,
            message: "Appointment updated successfully"
        });
    }
    catch (error) {
        console.error("Update appointment error:", error);
        return res.status(400).json({
            success: false,
            message: error.message
        });
    }
};
exports.updateAppointment = updateAppointment;
/**
 * Check Booking Status (Queue Polling)
 * GET /appointments/status/:trackingId
 */
const checkBookingStatus = async (req, res) => {
    try {
        const { trackingId } = req.params;
        const statusData = await redis_1.default.get(`booking_status:${trackingId}`);
        if (!statusData) {
            return res.json({ success: true, data: { status: "PENDING" } });
        }
        return res.json({ success: true, data: JSON.parse(statusData) });
    }
    catch (err) {
        console.error("Check booking status error:", err);
        return res.status(500).json({ success: false, message: "Status check failed" });
    }
};
exports.checkBookingStatus = checkBookingStatus;
