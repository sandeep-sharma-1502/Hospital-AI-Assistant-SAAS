import prisma from "../../config/prisma"
import { findSlotsFromReadModel } from "../../read-models/slot.read-model"

type SlotSearchInput = {
  departmentSlug: string
  date: string
  startTime: string
  endTime: string
}

type RankedDoctor = {
  doctorId: number
  doctorName: string
  experience: number
  slots: string[]
  score: number
}

export const findRankedSlotsForAI = async (
  input: SlotSearchInput
) => {

  /**
   * Step 1: find doctors in department
   */
  const doctors = await prisma.doctor.findMany({
    where: {
      department: { slug: input.departmentSlug },
      deletedAt: null
    },
    select: {
      id: true,
      name: true,
      experienceYears: true
    }
  })

  const rankedResults: RankedDoctor[] = []

  /**
   * Step 2: lookup slots from Redis read model
   */
  for (const doctor of doctors) {

    const allSlots = await findSlotsFromReadModel(
      doctor.id,
      input.date
    )

    /**
     * Filter slots within requested time window
     */
    const slots = allSlots.filter(
      (time: string) =>
        time >= input.startTime &&
        time <= input.endTime
    )

    if (!slots.length) continue

    /**
     * Earliest slot priority
     */
    const earliestSlot = slots[0]

    const slotTimestamp = Date.parse(
      `${input.date}T${earliestSlot}`
    )

    const slotPriority =
      1000000000000 - slotTimestamp

    /**
     * Ranking score
     */
    const score =
      slotPriority * 0.000001 +
      (doctor.experienceYears ?? 0) * 5

    rankedResults.push({
      doctorId: doctor.id,
      doctorName: doctor.name,
      experience: doctor.experienceYears ?? 0,
      slots,
      score
    })

  }

  /**
   * Step 3: sort doctors by score
   */
  rankedResults.sort((a, b) => b.score - a.score)

  /**
   * Step 4: return top 10
   */
  return rankedResults.slice(0, 10)

}