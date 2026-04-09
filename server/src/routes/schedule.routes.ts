import { Router } from "express"
import * as scheduleController from "../controllers/schedule.controller"
import adminAuth from "../middlewares/admin-auth.middleware"

const router = Router()

router.post("/", adminAuth, scheduleController.createSchedule)

router.get("/:doctorId", adminAuth, scheduleController.getDoctorSchedules)

router.put("/:id", adminAuth, scheduleController.updateSchedule)

router.delete("/:id", adminAuth, scheduleController.deleteSchedule)

export default router