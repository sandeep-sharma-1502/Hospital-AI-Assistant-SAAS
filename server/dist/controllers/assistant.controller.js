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
exports.setupAssistantSocket = void 0;
const crypto_1 = require("crypto");
const assistant_service_1 = require("../services/assistant.service");
const sessionService = __importStar(require("../services/session.service"));
// ─────────────────────────────────────────────────────────────────────────────
// ChatGPT-style real-time AI conversation via Socket.IO
// + Automatic Session + InteractionLog tracking in DB
//
// On connect    → create Session (ACTIVE) in DB
// On message    → log USER turn, get AI, log ASSISTANT turn
// On disconnect → update Session to COMPLETED
// ─────────────────────────────────────────────────────────────────────────────
const setupAssistantSocket = (io) => {
    const activeStreams = new Map();
    // Track session per socket: socketId → sessionId
    const socketSessions = new Map();
    // Track turn sequence per session: sessionId → sequence
    const sessionSeq = new Map();
    // Track userName per socket: socketId → userName
    const socketUsers = new Map();
    const nextSeq = (sessionId) => {
        const n = (sessionSeq.get(sessionId) || 0) + 1;
        sessionSeq.set(sessionId, n);
        return n;
    };
    io.on("connection", async (socket) => {
        console.log(`🔌 [Assistant] Connected: ${socket.id}`);
        // ── Read user identity from frontend handshake ─────────────────────
        const authUserId = socket.handshake.auth?.userId
            ? Number(socket.handshake.auth.userId)
            : null;
        const authUserName = socket.handshake.auth?.userName || null;
        if (authUserId) {
            console.log(`👤 [Session] Identified user: ${authUserName} (id=${authUserId})`);
        }
        else {
            console.log(`👤 [Session] Anonymous connection`);
        }
        // ── Create a new Session in DB on each connection ──────────────────
        const sessionId = (0, crypto_1.randomUUID)();
        socketSessions.set(socket.id, sessionId);
        sessionSeq.set(sessionId, 0);
        try {
            await sessionService.startSession({
                sessionId,
                patientId: authUserId, // ✅ Link real user if logged in
                type: "CHAT",
                source: "WEBSITE",
                language: "hi-IN",
            });
            console.log(`📝 [Session] Started: ${sessionId}`);
        }
        catch (err) {
            console.error("Session start error:", err.message);
        }
        // Store userName for use in AI prompt personalization
        socketUsers.set(socket.id, authUserName);
        // ── Text Message ────────────────────────────────────────────────────
        socket.on("user_message", async (data) => {
            const sessionId = socketSessions.get(socket.id);
            const startTime = Date.now();
            try {
                console.log(`💬 [Text] ${socket.id}: "${data.text}"`);
                activeStreams.set(socket.id, true);
                socket.emit("ai_thinking");
                // Log user turn
                const userSeq = nextSeq(sessionId);
                await sessionService.addLog({
                    sessionId,
                    sequence: userSeq,
                    role: "USER",
                    type: "TEXT",
                    message: data.text,
                }).catch(() => { });
                // Stream GPT response
                const stream = await assistant_service_1.assistantService.streamAIResponse(data.text, data.history || []);
                let fullText = "";
                let sentenceBuffer = "";
                for await (const chunk of stream) {
                    if (!activeStreams.get(socket.id))
                        break;
                    const delta = chunk.choices?.[0]?.delta?.content || "";
                    if (!delta)
                        continue;
                    fullText += delta;
                    sentenceBuffer += delta;
                    socket.emit("ai_stream", { text: delta });
                    const isSentenceEnd = /[।.!?]\s*$/.test(sentenceBuffer) || sentenceBuffer.length > 100;
                    if (isSentenceEnd && sentenceBuffer.trim()) {
                        const audio = await assistant_service_1.assistantService.textToSpeech(sentenceBuffer.trim());
                        if (audio)
                            socket.emit("ai_audio", { audio });
                        sentenceBuffer = "";
                    }
                }
                // Flush remaining
                if (sentenceBuffer.trim() && activeStreams.get(socket.id)) {
                    const audio = await assistant_service_1.assistantService.textToSpeech(sentenceBuffer.trim());
                    if (audio)
                        socket.emit("ai_audio", { audio });
                }
                // Tool actions (run in parallel after stream)
                const toolResult = await assistant_service_1.assistantService.handleToolAction(data.text, data.history || []);
                if (toolResult?.action && toolResult.action !== "CHAT") {
                    socket.emit("ai_action", { action: toolResult.action, data: toolResult.data });
                    // Log tool call
                    await sessionService.addLog({
                        sessionId,
                        sequence: nextSeq(sessionId),
                        role: "TOOL",
                        type: "TOOL_CALL",
                        message: `Tool: ${toolResult.action}`,
                        toolName: toolResult.action,
                        latencyMs: Date.now() - startTime,
                    }).catch(() => { });
                }
                socket.emit("ai_stream_end", { text: fullText });
                activeStreams.set(socket.id, false);
                // Log assistant turn
                await sessionService.addLog({
                    sessionId,
                    sequence: nextSeq(sessionId),
                    role: "ASSISTANT",
                    type: "TEXT",
                    message: fullText,
                    latencyMs: Date.now() - startTime,
                }).catch(() => { });
            }
            catch (err) {
                console.error(`❌ [Text Error] ${socket.id}:`, err.message);
                socket.emit("ai_error", { message: "AI response failed" });
                activeStreams.set(socket.id, false);
            }
        });
        // ── Voice Message ───────────────────────────────────────────────────
        socket.on("voice_audio", async (data) => {
            const sessionId = socketSessions.get(socket.id);
            const startTime = Date.now();
            try {
                console.log(`🎤 [Voice] ${socket.id}: received audio`);
                activeStreams.set(socket.id, true);
                socket.emit("ai_thinking");
                // STT
                const audioBuffer = Buffer.from(data.audio, "base64");
                const userText = await assistant_service_1.assistantService.speechToText(audioBuffer);
                if (!userText) {
                    socket.emit("ai_error", { message: "Could not understand audio" });
                    activeStreams.set(socket.id, false);
                    return;
                }
                console.log(`📝 [STT] ${socket.id}: "${userText}"`);
                socket.emit("transcription", { text: userText });
                // Log user voice turn
                await sessionService.addLog({
                    sessionId,
                    sequence: nextSeq(sessionId),
                    role: "USER",
                    type: "TEXT",
                    message: userText,
                    latencyMs: Date.now() - startTime,
                }).catch(() => { });
                // Stream GPT response
                const stream = await assistant_service_1.assistantService.streamAIResponse(userText, data.history || []);
                let fullText = "";
                let sentenceBuffer = "";
                for await (const chunk of stream) {
                    if (!activeStreams.get(socket.id))
                        break;
                    const delta = chunk.choices?.[0]?.delta?.content || "";
                    if (!delta)
                        continue;
                    fullText += delta;
                    sentenceBuffer += delta;
                    socket.emit("ai_stream", { text: delta });
                    const isSentenceEnd = /[।.!?]\s*$/.test(sentenceBuffer) || sentenceBuffer.length > 100;
                    if (isSentenceEnd && sentenceBuffer.trim()) {
                        const audio = await assistant_service_1.assistantService.textToSpeech(sentenceBuffer.trim());
                        if (audio)
                            socket.emit("ai_audio", { audio });
                        sentenceBuffer = "";
                    }
                }
                if (sentenceBuffer.trim() && activeStreams.get(socket.id)) {
                    const audio = await assistant_service_1.assistantService.textToSpeech(sentenceBuffer.trim());
                    if (audio)
                        socket.emit("ai_audio", { audio });
                }
                const toolResult = await assistant_service_1.assistantService.handleToolAction(userText, data.history || []);
                if (toolResult?.action && toolResult.action !== "CHAT") {
                    socket.emit("ai_action", { action: toolResult.action, data: toolResult.data });
                }
                socket.emit("ai_stream_end", { text: fullText });
                activeStreams.set(socket.id, false);
                // Log assistant turn
                await sessionService.addLog({
                    sessionId,
                    sequence: nextSeq(sessionId),
                    role: "ASSISTANT",
                    type: "TEXT",
                    message: fullText,
                    latencyMs: Date.now() - startTime,
                }).catch(() => { });
            }
            catch (err) {
                console.error(`❌ [Voice Error] ${socket.id}:`, err.message);
                socket.emit("ai_error", { message: "Voice processing failed" });
                activeStreams.set(socket.id, false);
            }
        });
        // ── Interrupt ───────────────────────────────────────────────────────
        socket.on("interrupt", () => {
            console.log(`⛔ [Interrupt] ${socket.id}`);
            activeStreams.set(socket.id, false);
        });
        // ── Disconnect ──────────────────────────────────────────────────────
        socket.on("disconnect", async () => {
            console.log(`🔌 [Disconnected] ${socket.id}`);
            activeStreams.delete(socket.id);
            socketUsers.delete(socket.id);
            const sessionId = socketSessions.get(socket.id);
            if (sessionId) {
                try {
                    await sessionService.endSession(sessionId);
                    console.log(`✅ [Session] Ended: ${sessionId}`);
                }
                catch (err) {
                    console.error("Session end error:", err.message);
                }
                socketSessions.delete(socket.id);
                sessionSeq.delete(sessionId);
            }
        });
    });
};
exports.setupAssistantSocket = setupAssistantSocket;
