import { Request, Response } from "express"
import * as slotService from "../services/slot/slot.service"
import { findRankedSlotsForAI } from "../services/slot/slot.search"

/**
 * Get slots for a specific doctor
 * GET /slots?doctorId=5&date=2026-03-15
 */
export const getSlots = async (req: Request, res: Response) => {
  try {
    const doctorId = Number(req.query.doctorId)
    const dateStr = req.query.date as string

    if (!doctorId || isNaN(doctorId) || !dateStr) {
      return res.status(400).json({
        success: false,
        message: "doctorId and date are required"
      })
    }

    const date = new Date(dateStr)

    if (isNaN(date.getTime())) {
      return res.status(400).json({
        success: false,
        message: "Invalid date format"
      })
    }

    const slots = await slotService.fetchSlots(doctorId, date)

    return res.json({
      success: true,
      data: slots
    })

  } catch (error) {
    console.error("Get slots error:", error)

    return res.status(500).json({
      success: false,
      message: (error as Error).message || "Failed to fetch slots"
    })
  }
}


/**
 * Get available slots across doctors
 * GET /slots/available?department=cardiology&date=2026-03-15
 */
export const getAvailableSlots = async (
  req: Request,
  res: Response
) => {
  try {
    const { department, doctorId, date } = req.query

    if (!date) {
      return res.status(400).json({
        success: false,
        message: "date is required"
      })
    }

    const parsedDoctorId = doctorId ? Number(doctorId) : undefined

    if (doctorId && isNaN(parsedDoctorId!)) {
      return res.status(400).json({
        success: false,
        message: "Invalid doctorId"
      })
    }

    const slots = await slotService.getAvailableSlots({
      department: department as string,
      doctorId: parsedDoctorId,
      date: date as string
    })

    return res.json({
      success: true,
      data: slots
    })

  } catch (error) {
    console.error("Available slots error:", error)

    return res.status(500).json({
      success: false,
      message: (error as Error).message || "Failed to fetch available slots"
    })
  }
}


/**
 * Reserve slot (10 min lock)
 * POST /slots/reserve
 */
export const reserveSlotController = async (
  req: Request,
  res: Response
) => {
  try {
    const { slotId } = req.body

    if (!slotId || isNaN(Number(slotId))) {
      return res.status(400).json({
        success: false,
        message: "Valid slotId is required"
      })
    }

    const patientId = (req as any).user?.id

    if (!patientId) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized1"
      })
    }

    const slot = await slotService.reserveSlot(
      Number(slotId),
      patientId
    )

    return res.json({
      success: true,
      message: "Slot reserved for 10 minutes",
      data: slot
    })

  } catch (error) {
    console.error("Reserve slot error:", error)

    return res.status(400).json({
      success: false,
      message: (error as Error).message || "Failed to reserve slot"
    })
  }
}


/**
 * Release slot manually
 * POST /slots/release
 */
export const releaseSlot = async (
  req: Request,
  res: Response
) => {
  try {
    const { slotId } = req.body

    if (!slotId || isNaN(Number(slotId))) {
      return res.status(400).json({
        success: false,
        message: "Valid slotId is required"
      })
    }

    await slotService.releaseSlot(Number(slotId))

    return res.json({
      success: true,
      message: "Slot released"
    })

  } catch (error) {
    console.error("Release slot error:", error)

    return res.status(500).json({
      success: false,
      message: (error as Error).message || "Failed to release slot"
    })
  }
}


/**
 * AI Slot Search with Smart Ranking
 * POST /slots/ai-search
 */
export const aiSlotSearch = async (
  req: Request,
  res: Response
) => {
  try {
    const { department, date, startTime, endTime } = req.body

    if (!department || !date) {
      return res.status(400).json({
        success: false,
        message: "department and date required"
      })
    }

    const slots = await findRankedSlotsForAI({
      departmentSlug: department,
      date,
      startTime,
      endTime
    })

    return res.json({
      success: true,
      data: slots
    })

  } catch (error) {
    console.error("AI slot search error:", error)

    return res.status(500).json({
      success: false,
      message: (error as Error).message || "AI slot search failed"
    })
  }
}