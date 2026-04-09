import redlock from "../../config/redlock"

export const acquireSlotLock = async (slotId: number) => {

  const lock = await redlock.acquire(
    [`lock:slot:${slotId}`],
    5000
  )

  return lock
}