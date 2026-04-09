import { Worker } from "bullmq"
import redis from "../config/redis"
import { rebuildDoctorSlots } from "../services/slot/slot.rebuild"

const worker = new Worker(
  "slot-queue",
  async (job) => {

    if (job.name === "rebuild-doctor-slots") {

      const { doctorId } = job.data

      const daysToRebuild = 30

      for (let i = 0; i < daysToRebuild; i++) {

        const date = new Date()
        date.setDate(date.getDate() + i)

        await rebuildDoctorSlots(
          doctorId,
          date.toISOString()
        )

      }

    }

  },
  { connection: redis }
)

worker.on("completed", (job) => {
  console.log(`Slot rebuild job completed ${job.id}`)
})

worker.on("failed", (job, err) => {
  console.error(`Slot rebuild job failed ${job?.id}`, err)
})