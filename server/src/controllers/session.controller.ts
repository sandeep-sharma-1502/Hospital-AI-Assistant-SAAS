import { Request, Response } from "express";
import * as sessionService from "../services/session.service";
import { asyncHandler } from "../utils/async-handler";

// GET /api/v1/sessions
export const getSessions = asyncHandler(async (req: Request, res: Response) => {
    const data = await sessionService.getSessions(req.query);
    res.json({ success: true, data });
});

// GET /api/v1/sessions/:id
export const getSessionById = asyncHandler(async (req: Request, res: Response) => {
    const session = await sessionService.getSessionById(req.params.id);
    res.json({ success: true, data: session });
});

// POST /api/v1/sessions/start
export const startSession = asyncHandler(async (req: Request, res: Response) => {
    const session = await sessionService.startSession(req.body);
    res.json({ success: true, data: session });
});

// POST /api/v1/sessions/log
export const addLog = asyncHandler(async (req: Request, res: Response) => {
    const log = await sessionService.addLog(req.body);
    res.json({ success: true, data: log });
});

// POST /api/v1/sessions/end
export const endSession = asyncHandler(async (req: Request, res: Response) => {
    const session = await sessionService.endSession(req.body.sessionId);
    res.json({ success: true, data: session });
});