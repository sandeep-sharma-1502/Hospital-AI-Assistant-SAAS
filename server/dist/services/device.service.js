"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.registerDeviceToken = void 0;
const prisma_1 = __importDefault(require("../config/prisma"));
const registerDeviceToken = async (data) => {
    const existing = await prisma_1.default.deviceToken.findUnique({
        where: { token: data.token }
    });
    if (existing) {
        return existing;
    }
    return prisma_1.default.deviceToken.create({
        data: {
            token: data.token,
            userType: data.userType,
            userId: data.userId,
            platform: data.platform,
            provider: "FCM"
        }
    });
};
exports.registerDeviceToken = registerDeviceToken;
