"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.checkHealth = void 0;
const prisma_1 = __importDefault(require("../config/prisma"));
const redis_1 = __importDefault(require("../config/redis"));
const checkHealth = async () => {
    let dbStatus = "disconnected";
    let redisStatus = "disconnected";
    // DATABASE CHECK
    try {
        await prisma_1.default.$connect();
        dbStatus = "connected";
    }
    catch (error) {
        console.error("Database health check failed:", error);
        dbStatus = "error";
    }
    // REDIS CHECK
    try {
        await redis_1.default.ping();
        redisStatus = "connected";
    }
    catch (error) {
        console.error("Redis health check failed:", error);
        redisStatus = "error";
    }
    return {
        status: "ok",
        uptime: process.uptime(),
        services: {
            database: dbStatus,
            redis: redisStatus
        },
        timestamp: new Date().toISOString()
    };
};
exports.checkHealth = checkHealth;
