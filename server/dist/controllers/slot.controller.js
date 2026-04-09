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
Object.defineProperty(exports, "__esModule", { value: true });
exports.aiSlotSearch = exports.releaseSlot = exports.reserveSlotController = exports.getAvailableSlots = exports.getSlots = void 0;
const slotService = __importStar(require("../services/slot/slot.service"));
const slot_search_1 = require("../services/slot/slot.search");
/**
 * Get slots for a specific doctor
 * GET /slots?doctorId=5&date=2026-03-15
 */
const getSlots = async (req, res) => {
    try {
        const doctorId = Number(req.query.doctorId);
        const dateStr = req.query.date;
        if (!doctorId || isNaN(doctorId) || !dateStr) {
            return res.status(400).json({
                success: false,
                message: "doctorId and date are required"
            });
        }
        const date = new Date(dateStr);
        if (isNaN(date.getTime())) {
            return res.status(400).json({
                success: false,
                message: "Invalid date format"
            });
        }
        const slots = await slotService.fetchSlots(doctorId, date);
        return res.json({
            success: true,
            data: slots
        });
    }
    catch (error) {
        console.error("Get slots error:", error);
        return res.status(500).json({
            success: false,
            message: error.message || "Failed to fetch slots"
        });
    }
};
exports.getSlots = getSlots;
/**
 * Get available slots across doctors
 * GET /slots/available?department=cardiology&date=2026-03-15
 */
const getAvailableSlots = async (req, res) => {
    try {
        const { department, doctorId, date } = req.query;
        if (!date) {
            return res.status(400).json({
                success: false,
                message: "date is required"
            });
        }
        const parsedDoctorId = doctorId ? Number(doctorId) : undefined;
        if (doctorId && isNaN(parsedDoctorId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid doctorId"
            });
        }
        const slots = await slotService.getAvailableSlots({
            department: department,
            doctorId: parsedDoctorId,
            date: date
        });
        return res.json({
            success: true,
            data: slots
        });
    }
    catch (error) {
        console.error("Available slots error:", error);
        return res.status(500).json({
            success: false,
            message: error.message || "Failed to fetch available slots"
        });
    }
};
exports.getAvailableSlots = getAvailableSlots;
/**
 * Reserve slot (10 min lock)
 * POST /slots/reserve
 */
const reserveSlotController = async (req, res) => {
    try {
        const { slotId } = req.body;
        if (!slotId || isNaN(Number(slotId))) {
            return res.status(400).json({
                success: false,
                message: "Valid slotId is required"
            });
        }
        const patientId = req.user?.id;
        if (!patientId) {
            return res.status(401).json({
                success: false,
                message: "Unauthorized1"
            });
        }
        const slot = await slotService.reserveSlot(Number(slotId), patientId);
        return res.json({
            success: true,
            message: "Slot reserved for 10 minutes",
            data: slot
        });
    }
    catch (error) {
        console.error("Reserve slot error:", error);
        return res.status(400).json({
            success: false,
            message: error.message || "Failed to reserve slot"
        });
    }
};
exports.reserveSlotController = reserveSlotController;
/**
 * Release slot manually
 * POST /slots/release
 */
const releaseSlot = async (req, res) => {
    try {
        const { slotId } = req.body;
        if (!slotId || isNaN(Number(slotId))) {
            return res.status(400).json({
                success: false,
                message: "Valid slotId is required"
            });
        }
        await slotService.releaseSlot(Number(slotId));
        return res.json({
            success: true,
            message: "Slot released"
        });
    }
    catch (error) {
        console.error("Release slot error:", error);
        return res.status(500).json({
            success: false,
            message: error.message || "Failed to release slot"
        });
    }
};
exports.releaseSlot = releaseSlot;
/**
 * AI Slot Search with Smart Ranking
 * POST /slots/ai-search
 */
const aiSlotSearch = async (req, res) => {
    try {
        const { department, date, startTime, endTime } = req.body;
        if (!department || !date) {
            return res.status(400).json({
                success: false,
                message: "department and date required"
            });
        }
        const slots = await (0, slot_search_1.findRankedSlotsForAI)({
            departmentSlug: department,
            date,
            startTime,
            endTime
        });
        return res.json({
            success: true,
            data: slots
        });
    }
    catch (error) {
        console.error("AI slot search error:", error);
        return res.status(500).json({
            success: false,
            message: error.message || "AI slot search failed"
        });
    }
};
exports.aiSlotSearch = aiSlotSearch;
