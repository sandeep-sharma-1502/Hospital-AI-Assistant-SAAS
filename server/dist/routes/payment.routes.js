"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const payment_controller_1 = require("../controllers/payment.controller");
const router = (0, express_1.Router)();
// Webhook route handles incoming events from Razorpay
router.post("/razorpay/webhook", payment_controller_1.razorpayWebhook);
exports.default = router;
