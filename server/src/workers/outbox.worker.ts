import prisma from "../config/prisma"
import { notificationQueue } from "../queues/notification.queue"

export const processOutbox = async () => {

  try {

    const events = await prisma.outboxEvent.findMany({
      where: {
        status: "PENDING"
      },
      orderBy: {
        createdAt: "asc"
      },
      take: 50
    })

    if (!events.length) {
      return
    }

    console.log(`Processing ${events.length} outbox events`)

    for (const event of events) {

      try {

        /**
         * Push event to queue
         */
        await notificationQueue.add(
          event.eventType,
          event.payload
        )

        /**
         * Mark event as processed
         */
        await prisma.outboxEvent.update({
          where: { id: event.id },
          data: {
            status: "PROCESSED",
            processedAt: new Date()
          }
        })

      } catch (error) {

        console.error(
          `Failed to process outbox event ${event.id}`,
          error
        )

      }

    }

  } catch (error) {

    console.error("Outbox processing failed:", error)

  }

}