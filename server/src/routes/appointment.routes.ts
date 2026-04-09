import { Router } from "express"
import * as appointmentController from "../controllers/appointment.controller"

const router = Router()

router.post("/", appointmentController.createAppointment)

router.get("/", appointmentController.getAppointments)

router.get("/status/:trackingId", appointmentController.checkBookingStatus)

router.get("/:id", appointmentController.getAppointmentById)

router.post("/:id/cancel", appointmentController.cancelAppointment)

router.post("/:id/reschedule", appointmentController.rescheduleAppointment)

router.patch("/:id", appointmentController.updateAppointment)

export default router