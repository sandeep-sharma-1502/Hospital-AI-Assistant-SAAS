import Razorpay from "razorpay"
import crypto from "crypto"

// Make sure to load RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET in .env
const getKeyId = () => process.env.RAZORPAY_KEY_ID || "rzp_test_xxxxxx"
const getKeySecret = () => process.env.RAZORPAY_KEY_SECRET || "xxxxxxxx"

const getRazorpayInstance = () => {
  return new Razorpay({
    key_id: getKeyId(),
    key_secret: getKeySecret(),
  })
}

/**
 * Creates a Razorpay Order
 * @param amount Amount in INR (will be converted to paisa automatically)
 * @param receipt Custom receipt ID
 */
export const createRazorpayOrder = async (
  amount: number,
  receipt: string
) => {
  const instance = getRazorpayInstance()

  const options = {
    amount: Math.round(amount * 100), // convert to paisa
    currency: "INR",
    receipt,
    payment_capture: 1 // Auto capture
  }

  const order = await instance.orders.create(options)
  return order
}

/**
 * Verifies Razorpay webhook signature
 */
export const verifyRazorpaySignature = (
  orderId: string,
  paymentId: string,
  signature: string
): boolean => {
  const generatedSignature = crypto
    .createHmac("sha256", getKeySecret())
    .update(`${orderId}|${paymentId}`)
    .digest("hex")

  return generatedSignature === signature
}

/**
 * Verifies Razorpay generic webhook
 */
export const verifyWebhookSignature = (
  rawBody: string,
  signature: string,
  secret: string = process.env.RAZORPAY_WEBHOOK_SECRET || "default_webhook_secret"
): boolean => {
  const expectedSignature = crypto
    .createHmac("sha256", secret)
    .update(rawBody)
    .digest("hex")

  return expectedSignature === signature
}
