import { Request, Response } from "express"
import * as appointmentService from "../services/appointment.service"
import { bookingQueue } from "../config/queue"
import redis from "../config/redis"

/**
 * Create Appointment
 * POST /appointments
 */
export const createAppointment = async (req: Request, res: Response) => {

  try {

    const {
      slotId,
      patientId: bodyPatientId,
      mode = "DIRECT",         // DIRECT | PAYMENT
      source = "PATIENT"       // ADMIN | PATIENT | AI
    } = req.body

    /**
     * 🔥 Decide patientId dynamically
     */
    const authUserId = (req as any).user?.id

    let patientId: number | undefined

    if (source === "PATIENT") {
      patientId = authUserId
    } else {
      patientId = bodyPatientId
    }

    /**
     * ❌ Validations
     */
    if (!slotId) {
      return res.status(400).json({
        success: false,
        message: "slotId is required"
      })
    }

    if (!patientId) {
      return res.status(400).json({
        success: false,
        message: "patientId is required"
      })
    }

    /**
     * 🚀 Enqueue the booking job for asynchronous processing
     */
    const job = await bookingQueue.add("process-booking", {
      slotId: Number(slotId),
      patientId: Number(patientId),
      mode,
      source
    })

    return res.status(202).json({
      success: true,
      data: { status: "QUEUED", trackingId: job.id },
      message: "Booking request queued"
    })

  } catch (error) {

    console.error("Create appointment error:", error)

    return res.status(400).json({
      success: false,
      message: (error as Error).message
    })

  }

}

/**
 * Get Appointments
 * GET /appointments
 */
export const getAppointments = async (req: Request, res: Response) => {

  try {

    const appointments = await appointmentService.getAppointments(req.query)

    return res.json({
      success: true,
      data: appointments
    })

  } catch (error) {

    console.error("Get appointments error:", error)

    return res.status(500).json({
      success: false,
      message: "Failed to fetch appointments"
    })

  }

}

/**
 * Get Appointment by ID
 * GET /appointments/:id
 */
export const getAppointmentById = async (req: Request, res: Response) => {

  try {

    const id = Number(req.params.id)

    if (!id) {
      return res.status(400).json({
        success: false,
        message: "Invalid appointment id"
      })
    }

    const appointment = await appointmentService.getAppointmentById(id)

    return res.json({
      success: true,
      data: appointment
    })

  } catch (error) {

    console.error("Get appointment error:", error)

    return res.status(500).json({
      success: false,
      message: "Failed to fetch appointment"
    })

  }

}

/**
 * Cancel Appointment
 * POST /appointments/:id/cancel
 */
export const cancelAppointment = async (req: Request, res: Response) => {

  try {

    const id = Number(req.params.id)

    if (!id) {
      return res.status(400).json({
        success: false,
        message: "Invalid appointment id"
      })
    }

    await appointmentService.cancelAppointment(id)

    return res.json({
      success: true,
      message: "Appointment cancelled successfully"
    })

  } catch (error) {

    console.error("Cancel appointment error:", error)

    return res.status(400).json({
      success: false,
      message: (error as Error).message
    })

  }

}

export const rescheduleAppointment = async (req: Request, res: Response) => {

  try {

    const appointmentId = Number(req.params.id)
    const { newSlotId } = req.body

    if (!appointmentId || !newSlotId) {
      return res.status(400).json({
        success: false,
        message: "appointmentId and newSlotId required"
      })
    }

    const appointment = await appointmentService.rescheduleAppointment(
      appointmentId,
      newSlotId
    )

    return res.json({
      success: true,
      data: appointment
    })

  } catch (error) {

    console.error("Reschedule error:", error)

    return res.status(400).json({
      success: false,
      message: (error as Error).message
    })

  }

}

/**
 * Update Appointment
 * PATCH /appointments/:id
 */
export const updateAppointment = async (req: Request, res: Response) => {

  try {
    const id = Number(req.params.id)
    const data = req.body

    if (!id) {
      return res.status(400).json({
        success: false,
        message: "Invalid appointment id"
      })
    }

    const appointment = await appointmentService.updateAppointment(id, data)

    return res.json({
      success: true,
      data: appointment,
      message: "Appointment updated successfully"
    })

  } catch (error) {
    console.error("Update appointment error:", error)
    return res.status(400).json({
      success: false,
      message: (error as Error).message
    })
  }

}

/**
 * Check Booking Status (Queue Polling)
 * GET /appointments/status/:trackingId
 */
export const checkBookingStatus = async (req: Request, res: Response) => {
  try {
    const { trackingId } = req.params;
    const statusData = await redis.get(`booking_status:${trackingId}`);
    
    if (!statusData) {
      return res.json({ success: true, data: { status: "PENDING" } });
    }
    
    return res.json({ success: true, data: JSON.parse(statusData) });
  } catch (err) {
    console.error("Check booking status error:", err);
    return res.status(500).json({ success: false, message: "Status check failed" });
  }
}