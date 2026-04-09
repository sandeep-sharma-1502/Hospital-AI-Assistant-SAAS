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
exports.deleteSchedule = exports.updateSchedule = exports.createSchedule = exports.getDoctorSchedules = exports.getSchedules = void 0;
const prisma_1 = __importDefault(require("../config/prisma"));
const scheduleService = __importStar(require("../services/schedule.service"));
const getSchedules = async (req, res) => {
    // Returns all schedules across all doctors (admin view)
    const schedules = await prisma_1.default.schedule.findMany({
        where: { deletedAt: null },
        orderBy: { dayOfWeek: "asc" }
    });
    res.json({ success: true, data: schedules });
};
exports.getSchedules = getSchedules;
const getDoctorSchedules = async (req, res) => {
    const doctorId = Number(req.params.doctorId);
    const schedules = await scheduleService.getDoctorSchedules(doctorId);
    res.json({
        success: true,
        data: schedules
    });
};
exports.getDoctorSchedules = getDoctorSchedules;
const createSchedule = async (req, res) => {
    const schedule = await scheduleService.createSchedule(req.body);
    res.status(201).json({
        success: true,
        data: schedule
    });
};
exports.createSchedule = createSchedule;
const updateSchedule = async (req, res) => {
    const id = Number(req.params.id);
    const schedule = await scheduleService.updateSchedule(id, req.body);
    res.json({
        success: true,
        data: schedule
    });
};
exports.updateSchedule = updateSchedule;
const deleteSchedule = async (req, res) => {
    const id = Number(req.params.id);
    await scheduleService.deleteSchedule(id);
    res.json({
        success: true
    });
};
exports.deleteSchedule = deleteSchedule;
