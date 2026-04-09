"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.publishEvent = void 0;
const queue_1 = require("../config/queue");
const publishEvent = async (eventName, payload) => {
    if (!queue_1.appointmentQueue) {
        console.error("❌ appointmentQueue not initialized");
        return;
    }
    try {
        await queue_1.appointmentQueue.add(eventName, payload, {
            attempts: 3, // retry 3 times
            backoff: {
                type: "exponential",
                delay: 5000
            },
            removeOnComplete: true,
            removeOnFail: false
        });
        console.log(`✅ Event published: ${eventName}`);
    }
    catch (error) {
        console.error("❌ Failed to publish event:", {
            eventName,
            payload,
            error
        });
    }
};
exports.publishEvent = publishEvent;
