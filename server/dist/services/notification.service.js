"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.markAsRead = exports.getNotifications = exports.createNotification = void 0;
const prisma_1 = __importDefault(require("../config/prisma"));
const firebase_service_1 = require("../integrations/firebase.service");
const createNotification = async (data) => {
    const notification = await prisma_1.default.notification.create({
        data: {
            userType: data.userType,
            userId: data.userId,
            title: data.title,
            message: data.message,
            type: data.type
        }
    });
    /**
     * Send push notifications
     */
    const tokens = await prisma_1.default.deviceToken.findMany({
        where: {
            userId: data.userId,
            isActive: true
        }
    });
    for (const device of tokens) {
        await (0, firebase_service_1.sendPushNotification)(device.token, data.title, data.message);
    }
    return notification;
};
exports.createNotification = createNotification;
const getNotifications = async (userId) => {
    return prisma_1.default.notification.findMany({
        where: {
            userId,
            deletedAt: null
        },
        orderBy: {
            createdAt: "desc"
        }
    });
};
exports.getNotifications = getNotifications;
const markAsRead = async (id) => {
    return prisma_1.default.notification.update({
        where: { id },
        data: {
            isRead: true,
            readAt: new Date()
        }
    });
};
exports.markAsRead = markAsRead;
