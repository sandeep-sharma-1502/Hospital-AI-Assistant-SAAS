"use strict";
// src/routes/assistant.routes.ts
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const assistant_service_1 = require("../services/assistant.service");
const async_handler_1 = require("../utils/async-handler");
// import adminAuth from "../middlewares/admin-auth.middleware";
const router = (0, express_1.Router)();
/**
 * @route   POST /api/assistant/chat
 * @desc    Text-based AI interaction (New unified flow)
 */
router.post("/chat", 
// adminAuth, // optional
(0, async_handler_1.asyncHandler)(async (req, res) => {
    const { message, history } = req.body;
    console.log(`📨 [REST] POST /api/assistant/chat: "${message}"`);
    if (!message) {
        return res.status(400).json({
            success: false,
            message: "Message is required",
        });
    }
    // ✅ NEW UNIFIED FLOW
    const result = await assistant_service_1.assistantService.handleRequest({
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
}));
/**
 * 🎤 VOICE API (NEW 🔥)
 * @route   POST /api/assistant/voice
 */
router.post("/voice", (0, async_handler_1.asyncHandler)(async (req, res) => {
    const { audio, history } = req.body;
    console.log("🎤 [REST] POST /api/assistant/voice (audio received)");
    if (!audio) {
        return res.status(400).json({
            success: false,
            message: "Audio is required",
        });
    }
    const audioBuffer = Buffer.from(audio, "base64");
    const result = await assistant_service_1.assistantService.handleRequest({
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
}));
/**
 * @route   GET /api/assistant/status
 */
router.get("/status", (req, res) => {
    res.json({
        status: "Assistant Service is Online",
        model: "gpt-4o-mini",
    });
});
exports.default = router;
