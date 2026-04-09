"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.acquireSlotLock = void 0;
const redlock_1 = __importDefault(require("../../config/redlock"));
const acquireSlotLock = async (slotId) => {
    const lock = await redlock_1.default.acquire([`lock:slot:${slotId}`], 5000);
    return lock;
};
exports.acquireSlotLock = acquireSlotLock;
