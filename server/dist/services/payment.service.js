"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.verifyWebhookSignature = exports.verifyRazorpaySignature = exports.createRazorpayOrder = void 0;
const razorpay_1 = __importDefault(require("razorpay"));
const crypto_1 = __importDefault(require("crypto"));
// Make sure to load RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET in .env
const getKeyId = () => process.env.RAZORPAY_KEY_ID || "rzp_test_xxxxxx";
const getKeySecret = () => process.env.RAZORPAY_KEY_SECRET || "xxxxxxxx";
const getRazorpayInstance = () => {
    return new razorpay_1.default({
        key_id: getKeyId(),
        key_secret: getKeySecret(),
    });
};
/**
 * Creates a Razorpay Order
 * @param amount Amount in INR (will be converted to paisa automatically)
 * @param receipt Custom receipt ID
 */
const createRazorpayOrder = async (amount, receipt) => {
    const instance = getRazorpayInstance();
    const options = {
        amount: Math.round(amount * 100), // convert to paisa
        currency: "INR",
        receipt,
        payment_capture: 1 // Auto capture
    };
    const order = await instance.orders.create(options);
    return order;
};
exports.createRazorpayOrder = createRazorpayOrder;
/**
 * Verifies Razorpay webhook signature
 */
const verifyRazorpaySignature = (orderId, paymentId, signature) => {
    const generatedSignature = crypto_1.default
        .createHmac("sha256", getKeySecret())
        .update(`${orderId}|${paymentId}`)
        .digest("hex");
    return generatedSignature === signature;
};
exports.verifyRazorpaySignature = verifyRazorpaySignature;
/**
 * Verifies Razorpay generic webhook
 */
const verifyWebhookSignature = (rawBody, signature, secret = process.env.RAZORPAY_WEBHOOK_SECRET || "default_webhook_secret") => {
    const expectedSignature = crypto_1.default
        .createHmac("sha256", secret)
        .update(rawBody)
        .digest("hex");
    return expectedSignature === signature;
};
exports.verifyWebhookSignature = verifyWebhookSignature;
