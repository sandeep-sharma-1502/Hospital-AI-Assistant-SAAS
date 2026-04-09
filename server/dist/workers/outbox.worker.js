"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.processOutbox = void 0;
const prisma_1 = __importDefault(require("../config/prisma"));
const notification_queue_1 = require("../queues/notification.queue");
const processOutbox = async () => {
    try {
        const events = await prisma_1.default.outboxEvent.findMany({
            where: {
                status: "PENDING"
            },
            orderBy: {
                createdAt: "asc"
            },
            take: 50
        });
        if (!events.length) {
            return;
        }
        console.log(`Processing ${events.length} outbox events`);
        for (const event of events) {
            try {
                /**
                 * Push event to queue
                 */
                await notification_queue_1.notificationQueue.add(event.eventType, event.payload);
                /**
                 * Mark event as processed
                 */
                await prisma_1.default.outboxEvent.update({
                    where: { id: event.id },
                    data: {
                        status: "PROCESSED",
                        processedAt: new Date()
                    }
                });
            }
            catch (error) {
                console.error(`Failed to process outbox event ${event.id}`, error);
            }
        }
    }
    catch (error) {
        console.error("Outbox processing failed:", error);
    }
};
exports.processOutbox = processOutbox;
