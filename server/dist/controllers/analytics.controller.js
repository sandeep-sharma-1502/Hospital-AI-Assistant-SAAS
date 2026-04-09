"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.getDashboardStats = void 0;
const prisma_1 = __importDefault(require("../config/prisma"));
const async_handler_1 = require("../utils/async-handler");
exports.getDashboardStats = (0, async_handler_1.asyncHandler)(async (req, res) => {
    const [totalSessions, totalAppointments, totalDoctors, totalPatients,] = await Promise.all([
        prisma_1.default.session.count(),
        prisma_1.default.appointment.count(),
        prisma_1.default.doctor.count(),
        prisma_1.default.patient.count(),
    ]);
    // ── Last 7 days session trend ──────────────────────────────────────────
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
    const recentSessions = await prisma_1.default.session.findMany({
        where: { startedAt: { gte: sevenDaysAgo } },
        select: { startedAt: true },
    });
    const sessionDataMap = {};
    for (let i = 6; i >= 0; i--) {
        const d = new Date();
        d.setDate(d.getDate() - i);
        sessionDataMap[d.toISOString().split("T")[0]] = 0;
    }
    recentSessions.forEach((s) => {
        if (s.startedAt) {
            const key = s.startedAt.toISOString().split("T")[0];
            if (sessionDataMap[key] !== undefined)
                sessionDataMap[key]++;
        }
    });
    const chartData = Object.entries(sessionDataMap).map(([date, sessions]) => ({ date, sessions }));
    // ── Appointment status breakdown (for PieChart) ───────────────────────
    const apptStatusGroups = await prisma_1.default.appointment.groupBy({
        by: ["status"],
        _count: { _all: true },
    });
    const appointmentBreakdown = apptStatusGroups.map((g) => ({
        name: g.status,
        value: g._count._all,
    }));
    // ── Weekly appointment trend (for BarChart) ────────────────────────────
    const recentAppts = await prisma_1.default.appointment.findMany({
        where: { date: { gte: sevenDaysAgo } },
        select: { date: true, status: true },
    });
    const apptDataMap = {};
    for (let i = 6; i >= 0; i--) {
        const d = new Date();
        d.setDate(d.getDate() - i);
        apptDataMap[d.toISOString().split("T")[0]] = 0;
    }
    recentAppts.forEach((a) => {
        if (a.date) {
            const key = new Date(a.date).toISOString().split("T")[0];
            if (apptDataMap[key] !== undefined)
                apptDataMap[key]++;
        }
    });
    const appointmentTrend = Object.entries(apptDataMap).map(([date, appointments]) => ({ date, appointments }));
    res.json({
        success: true,
        data: {
            totalSessions,
            totalAppointments,
            totalDoctors,
            totalPatients,
            chartData,
            appointmentBreakdown,
            appointmentTrend,
        },
    });
});
