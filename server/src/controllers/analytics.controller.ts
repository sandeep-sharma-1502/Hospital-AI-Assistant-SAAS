import { Request, Response } from "express";
import prisma from "../config/prisma";
import { asyncHandler } from "../utils/async-handler";

export const getDashboardStats = asyncHandler(async (req: Request, res: Response) => {
    const [
        totalSessions,
        totalAppointments,
        totalDoctors,
        totalPatients,
    ] = await Promise.all([
        prisma.session.count(),
        prisma.appointment.count(),
        prisma.doctor.count(),
        prisma.patient.count(),
    ]);

    // ── Last 7 days session trend ──────────────────────────────────────────
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

    const recentSessions = await prisma.session.findMany({
        where: { startedAt: { gte: sevenDaysAgo } },
        select: { startedAt: true },
    });

    const sessionDataMap: { [key: string]: number } = {};
    for (let i = 6; i >= 0; i--) {
        const d = new Date();
        d.setDate(d.getDate() - i);
        sessionDataMap[d.toISOString().split("T")[0]] = 0;
    }
    recentSessions.forEach((s) => {
        if (s.startedAt) {
            const key = s.startedAt.toISOString().split("T")[0];
            if (sessionDataMap[key] !== undefined) sessionDataMap[key]++;
        }
    });
    const chartData = Object.entries(sessionDataMap).map(([date, sessions]) => ({ date, sessions }));

    // ── Appointment status breakdown (for PieChart) ───────────────────────
    const apptStatusGroups = await prisma.appointment.groupBy({
        by: ["status"],
        _count: { _all: true },
    });
    const appointmentBreakdown = apptStatusGroups.map((g) => ({
        name: g.status,
        value: g._count._all,
    }));

    // ── Weekly appointment trend (for BarChart) ────────────────────────────
    const recentAppts = await prisma.appointment.findMany({
        where: { date: { gte: sevenDaysAgo } },
        select: { date: true, status: true },
    });
    const apptDataMap: { [key: string]: number } = {};
    for (let i = 6; i >= 0; i--) {
        const d = new Date();
        d.setDate(d.getDate() - i);
        apptDataMap[d.toISOString().split("T")[0]] = 0;
    }
    recentAppts.forEach((a) => {
        if (a.date) {
            const key = new Date(a.date).toISOString().split("T")[0];
            if (apptDataMap[key] !== undefined) apptDataMap[key]++;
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
