import { Request, Response } from "express"
import prisma from "../config/prisma"
import { verifyWebhookSignature } from "../services/payment.service"
import { publishEvent } from "../lib/event-bus"
import { EVENTS } from "../utils/events"

export const razorpayWebhook = async (req: Request, res: Response) => {
  try {
    const signature = req.headers["x-razorpay-signature"] as string

    if (!signature) {
      return res.status(400).json({ error: "Missing signature" })
    }

    // Need raw body for verification
    const isValid = verifyWebhookSignature(
      (req as any).rawBody || JSON.stringify(req.body),
      signature
    )

    if (!isValid) {
      console.error("❌ Invalid Razorpay Webhook Signature")
      return res.status(400).json({ error: "Invalid signature" })
    }

    const { event, payload } = req.body

    if (event === "payment.captured") {
      const paymentData = payload.payment.entity

      const orderId = paymentData.order_id

      // 1. Find the payment in DB
      const payment = await prisma.payment.findUnique({
        where: { razorpayOrderId: orderId }
      })

      if (!payment) {
        console.error("Payment order not found in DB:", orderId)
        return res.status(404).json({ error: "Payment not found" })
      }

      if (payment.status === "PAID") {
        return res.status(200).json({ status: "ok" }) // Already processed
      }

      // 2. Update Payment & Appointment
      await prisma.$transaction(async (tx) => {

        await tx.payment.update({
          where: { id: payment.id },
          data: {
            status: "PAID",
            razorpayPaymentId: paymentData.id,
            razorpaySignature: signature
          }
        })

        const appointment = await tx.appointment.update({
          where: { id: payment.appointmentId },
          data: {
            status: "CONFIRMED",
            paymentStatus: "PAID"
          }
        })

        await tx.slot.update({
          where: { id: appointment.slotId },
          data: {
            status: "BOOKED",
            reservedUntil: null
          }
        })

      })

      console.log(`✅ Payment captured for Order: ${orderId}`)

    } else if (event === "payment.failed") {

      console.log(`❌ Payment failed for Order: ${payload.payment.entity.order_id}`)
      
      // Optionally update status to failed.
      // Slot will automatically un-reserve after 15 mins.

    }

    return res.status(200).json({ status: "ok" })

  } catch (error) {
    console.error("Webhook processing error:", error)
    return res.status(500).json({ error: "Internal Server Error" })
  }
}
