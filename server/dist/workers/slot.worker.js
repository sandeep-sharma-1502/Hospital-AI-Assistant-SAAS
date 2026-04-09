"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const bullmq_1 = require("bullmq");
const redis_1 = __importDefault(require("../config/redis"));
const slot_rebuild_1 = require("../services/slot/slot.rebuild");
const worker = new bullmq_1.Worker("slot-queue", async (job) => {
    if (job.name === "rebuild-doctor-slots") {
        const { doctorId } = job.data;
        const daysToRebuild = 30;
        for (let i = 0; i < daysToRebuild; i++) {
            const date = new Date();
            date.setDate(date.getDate() + i);
            await (0, slot_rebuild_1.rebuildDoctorSlots)(doctorId, date.toISOString());
        }
    }
}, { connection: redis_1.default });
worker.on("completed", (job) => {
    console.log(`Slot rebuild job completed ${job.id}`);
});
worker.on("failed", (job, err) => {
    console.error(`Slot rebuild job failed ${job?.id}`, err);
});
