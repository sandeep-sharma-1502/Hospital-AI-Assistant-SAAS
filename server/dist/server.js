"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.io = void 0;
require("dotenv/config");
const http_1 = __importDefault(require("http")); // Standard Node.js HTTP module
const socket_io_1 = require("socket.io"); // Socket.io install: npm install socket.io
const app_1 = __importDefault(require("./app"));
const assistant_controller_1 = require("./controllers/assistant.controller");
const kms_service_1 = require("./services/kms.service");
const PORT = process.env.PORT || 5000;
// 1. Create HTTP Server (Express app ko wrap karein)
const server = http_1.default.createServer(app_1.default);
// 2. Initialize Socket.io
const io = new socket_io_1.Server(server, {
    cors: {
        origin: "*", // Development mein frontend URL (e.g., http://localhost:3000) de sakte hain
        methods: ["GET", "POST"]
    },
    // Voice chunks ke liye buffering settings (Optional but good for real-time)
    pingTimeout: 60000,
});
exports.io = io;
// 3. Attach AI Assistant Logic to Socket
(0, assistant_controller_1.setupAssistantSocket)(io);
// 4. Listen using 'server' instead of 'app'
server.listen(PORT, async () => {
    console.log(`🚀 Server running on port ${PORT}`);
    console.log(`🎙️ AI Assistant Socket is active`);
    try {
        await kms_service_1.kmsService.initKnowledgeBase();
    }
    catch (error) {
        console.error("⚠️ Knowledge Base init failed, check DATABASE_URL and Vector Store config.", error);
    }
});
