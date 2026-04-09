"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.rebuildSlotIndex = void 0;
const prisma_1 = __importDefault(require("../config/prisma"));
const slot_read_model_1 = require("../read-models/slot.read-model");
const rebuildSlotIndex = async () => {
    const slots = await prisma_1.default.slot.findMany({
        where: { status: "AVAILABLE" }
    });
    for (const slot of slots) {
        const date = slot.date
            .toISOString()
            .split("T")[0];
        await (0, slot_read_model_1.addSlotToReadModel)(slot.doctorId, date, String(slot.startTime));
    }
};
exports.rebuildSlotIndex = rebuildSlotIndex;
