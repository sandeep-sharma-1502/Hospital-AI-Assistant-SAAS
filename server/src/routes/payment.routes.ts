import { Router } from "express"
import { razorpayWebhook } from "../controllers/payment.controller"

const router = Router()

// Webhook route handles incoming events from Razorpay
router.post("/razorpay/webhook", razorpayWebhook)

export default router
