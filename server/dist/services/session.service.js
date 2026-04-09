"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.getSessionById = exports.getSessions = exports.endSession = exports.addLog = exports.startSession = void 0;
const prisma_1 = __importDefault(require("../config/prisma"));
const startSession = async (data) => {
    return prisma_1.default.session.create({
        data: {
            id: data.sessionId,
            patientId: data.patientId || null,
            doctorId: data.doctorId || null,
            type: data.type || "CHAT",
            source: data.source || "WEBSITE",
            language: data.language || "hi-IN",
            startedAt: new Date()
        }
    });
};
exports.startSession = startSession;
const addLog = async (data) => {
    return prisma_1.default.interactionLog.create({
        data: {
            sessionId: data.sessionId,
            sequence: data.sequence,
            role: data.role,
            type: data.type,
            message: data.message,
            toolName: data.toolName,
            latencyMs: data.latencyMs
        }
    });
};
exports.addLog = addLog;
const endSession = async (sessionId) => {
    const session = await prisma_1.default.session.findUnique({ where: { id: sessionId } });
    let durationSec = null;
    if (session?.startedAt) {
        durationSec = Math.round((Date.now() - session.startedAt.getTime()) / 1000);
    }
    return prisma_1.default.session.update({
        where: { id: sessionId },
        data: {
            status: "COMPLETED",
            endedAt: new Date(),
            durationSec
        }
    });
};
exports.endSession = endSession;
const getSessions = async (query = {}) => {
    const pageNum = Number(query.page) || 1;
    const limitNum = Number(query.limit) || 10;
    const skip = (pageNum - 1) * limitNum;
    const where = {};
    if (query.status) {
        if (query.status === 'flagged') {
            where.isFlagged = true;
        }
        else if (query.status !== 'All') {
            where.status = query.status.toUpperCase();
        }
    }
    const [sessions, total] = await Promise.all([
        prisma_1.default.session.findMany({
            where,
            include: {
                patient: true,
                doctor: true,
                logs: {
                    orderBy: { sequence: 'asc' },
                    take: 3, // first few messages for summary preview
                },
            },
            orderBy: {
                startedAt: "desc"
            },
            skip,
            take: limitNum
        }),
        prisma_1.default.session.count({ where })
    ]);
    return {
        sessions,
        meta: {
            total,
            page: pageNum,
            limit: limitNum,
            totalPages: Math.ceil(total / limitNum)
        }
    };
};
exports.getSessions = getSessions;
const getSessionById = async (id) => {
    return prisma_1.default.session.findUnique({
        where: { id },
        include: {
            logs: true,
            patient: true,
            doctor: true
        }
    });
};
exports.getSessionById = getSessionById;
