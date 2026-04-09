"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.serverAdapter = void 0;
const api_1 = require("@bull-board/api");
const bullMQAdapter_1 = require("@bull-board/api/bullMQAdapter");
const express_1 = require("@bull-board/express");
const notification_queue_1 = require("../queues/notification.queue");
const serverAdapter = new express_1.ExpressAdapter();
exports.serverAdapter = serverAdapter;
serverAdapter.setBasePath("/admin/queues");
(0, api_1.createBullBoard)({
    queues: [new bullMQAdapter_1.BullMQAdapter(notification_queue_1.notificationQueue)],
    serverAdapter
});
