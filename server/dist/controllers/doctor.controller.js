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
exports.getDoctorCalendar = exports.deleteDoctor = exports.updateDoctor = exports.createDoctor = exports.getDoctorById = exports.getDoctors = void 0;
const doctorService = __importStar(require("../services/doctor.service"));
const async_handler_1 = require("../utils/async-handler");
const api_response_1 = require("../utils/api-response");
const slugify_1 = __importDefault(require("slugify"));
exports.getDoctors = (0, async_handler_1.asyncHandler)(async (req, res) => {
    const doctors = await doctorService.getDoctors(req.query);
    return res
        .status(200)
        .json(new api_response_1.ApiResponse(200, doctors));
});
exports.getDoctorById = (0, async_handler_1.asyncHandler)(async (req, res) => {
    const id = Number(req.params.id);
    if (isNaN(id)) {
        return res.status(400).json({
            success: false,
            message: "Invalid doctor id"
        });
    }
    const doctor = await doctorService.getDoctorById(id);
    return res
        .status(200)
        .json(new api_response_1.ApiResponse(200, doctor));
});
exports.createDoctor = (0, async_handler_1.asyncHandler)(async (req, res) => {
    const data = req.body;
    // slug generate
    data.slug = (0, slugify_1.default)(data.name + "-" + Date.now(), {
        lower: true,
        strict: true
    });
    const doctor = await doctorService.createDoctor(data);
    return res
        .status(201)
        .json(new api_response_1.ApiResponse(201, doctor, "Doctor created successfully"));
});
exports.updateDoctor = (0, async_handler_1.asyncHandler)(async (req, res) => {
    const id = Number(req.params.id);
    if (isNaN(id)) {
        return res.status(400).json({
            success: false,
            message: "Invalid doctor id"
        });
    }
    const data = req.body;
    if (data.name) {
        data.slug = (0, slugify_1.default)(data.name, {
            lower: true,
            strict: true
        });
    }
    const doctor = await doctorService.updateDoctor(id, data);
    return res
        .status(200)
        .json(new api_response_1.ApiResponse(200, doctor, "Doctor updated"));
});
exports.deleteDoctor = (0, async_handler_1.asyncHandler)(async (req, res) => {
    const id = Number(req.params.id);
    if (isNaN(id)) {
        return res.status(400).json({
            success: false,
            message: "Invalid doctor id"
        });
    }
    await doctorService.deleteDoctor(id);
    return res
        .status(200)
        .json(new api_response_1.ApiResponse(200, null, "Doctor deleted"));
});
const getDoctorCalendar = async (req, res) => {
    try {
        const doctorId = Number(req.params.id);
        const { date } = req.query;
        if (!doctorId || !date) {
            return res.status(400).json({
                success: false,
                message: "doctorId and date are required"
            });
        }
        const calendar = await doctorService.getDoctorCalendar(doctorId, date);
        return res.json({
            success: true,
            data: calendar
        });
    }
    catch (error) {
        console.error("Doctor calendar error:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to fetch doctor calendar"
        });
    }
};
exports.getDoctorCalendar = getDoctorCalendar;
