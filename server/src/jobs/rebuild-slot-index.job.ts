import prisma from "../config/prisma"
import { addSlotToReadModel } from "../read-models/slot.read-model"

export const rebuildSlotIndex = async () => {

  const slots = await prisma.slot.findMany({
    where: { status: "AVAILABLE" }
  })

  for (const slot of slots) {

    const date = slot.date
      .toISOString()
      .split("T")[0]

    await addSlotToReadModel(
      slot.doctorId,
      date,
      String(slot.startTime)
    )

  }

}