import { appointmentQueue } from "../config/queue"

export const publishEvent = async (
  eventName: string,
  payload: any
) => {

  if (!appointmentQueue) {
    console.error("❌ appointmentQueue not initialized")
    return
  }

  try {

    await appointmentQueue.add(eventName, payload, {
      attempts: 3, // retry 3 times
      backoff: {
        type: "exponential",
        delay: 5000
      },
      removeOnComplete: true,
      removeOnFail: false
    })

    console.log(`✅ Event published: ${eventName}`)

  } catch (error) {

    console.error("❌ Failed to publish event:", {
      eventName,
      payload,
      error
    })

  }

}