"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.saveOutboxEvent = void 0;
const saveOutboxEvent = async (tx, eventType, payload) => {
    return tx.outboxEvent.create({
        data: {
            eventType,
            payload
        }
    });
};
exports.saveOutboxEvent = saveOutboxEvent;
