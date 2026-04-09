import "dotenv/config";
import http from "http"; // Standard Node.js HTTP module
import { Server } from "socket.io"; // Socket.io install: npm install socket.io
import app from "./app";
import { setupAssistantSocket } from "./controllers/assistant.controller";
import { kmsService } from "./services/kms.service";

const PORT = process.env.PORT || 5000;

// 1. Create HTTP Server (Express app ko wrap karein)
const server = http.createServer(app);

// 2. Initialize Socket.io
const io = new Server(server, {
  cors: {
    origin: "*", // Development mein frontend URL (e.g., http://localhost:3000) de sakte hain
    methods: ["GET", "POST"]
  },
  // Voice chunks ke liye buffering settings (Optional but good for real-time)
  pingTimeout: 60000,
});

// 3. Attach AI Assistant Logic to Socket
setupAssistantSocket(io);

// 4. Listen using 'server' instead of 'app'
server.listen(PORT, async () => {
  console.log(`🚀 Server running on port ${PORT}`);
  console.log(`🎙️ AI Assistant Socket is active`);

  try {
    await kmsService.initKnowledgeBase();
  } catch (error) {
    console.error("⚠️ Knowledge Base init failed, check DATABASE_URL and Vector Store config.", error);
  }
});

// Export io instance agar kisi aur service mein use karna ho (e.g. notifications)
export { io };
