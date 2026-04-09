import prisma from "../config/prisma"

export const saveOutboxEvent = async (
  tx: any,
  eventType: string,
  payload: any
) => {

  return tx.outboxEvent.create({
    data: {
      eventType,
      payload
    }
  })

}