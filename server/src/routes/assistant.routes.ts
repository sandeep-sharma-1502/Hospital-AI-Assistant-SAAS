// src/routes/assistant.routes.ts

import { Router, Request, Response } from "express";
import { assistantService } from "../services/assistant.service";
import { asyncHandler } from "../utils/async-handler";
// import adminAuth from "../middlewares/admin-auth.middleware";

const router = Router();

/**
 * @route   POST /api/assistant/chat
 * @desc    Text-based AI interaction (New unified flow)
 */
router.post(
    "/chat",
    // adminAuth, // optional
    asyncHandler(async (req: Request, res: Response) => {
        const { message, history } = req.body;
        console.log(`📨 [REST] POST /api/assistant/chat: "${message}"`);

        if (!message) {
            return res.status(400).json({
                success: false,
                message: "Message is required",
            });
        }

        // ✅ NEW UNIFIED FLOW
        const result = await assistantService.handleRequest({
            message,
            history: history || [],
        });

        return res.status(200).json({
            success: true,
            data: {
                userText: result.userText,
                aiText: result.aiText,
                action: result.action,
                data: result.data,
            },
        });
    })
);

/**
 * 🎤 VOICE API (NEW 🔥)
 * @route   POST /api/assistant/voice
 */
router.post(
    "/voice",
    asyncHandler(async (req: Request, res: Response) => {
        const { audio, history } = req.body;
        console.log("🎤 [REST] POST /api/assistant/voice (audio received)");

        if (!audio) {
            return res.status(400).json({
                success: false,
                message: "Audio is required",
            });
        }

        const audioBuffer = Buffer.from(audio, "base64");

        const result = await assistantService.handleRequest({
            audioBuffer,
            history: history || [],
        });

        return res.status(200).json({
            success: true,
            data: {
                userText: result.userText,
                aiText: result.aiText,
                audio: result.audio,
                action: result.action,
                data: result.data,
            },
        });
    })
);

/**
 * @route   GET /api/assistant/status
 */
router.get("/status", (req: Request, res: Response) => {
    res.json({
        status: "Assistant Service is Online",
        model: "gpt-4o-mini",
    });
});

export default router;