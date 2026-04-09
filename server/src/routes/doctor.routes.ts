import { Router } from "express"
import * as doctorController from "../controllers/doctor.controller"
import { createDoctorValidator } from "../validators/doctor.validation"
import { validate } from "../utils/validate"
// import { requireAdmin } from "../middlewares/admin.middleware"

const router = Router()

// Public APIs
router.get("/", doctorController.getDoctors)

router.get("/:id", doctorController.getDoctorById)

// Admin APIs
router.post("/",
    // requireAdmin, 
    createDoctorValidator,
    validate,
    doctorController.createDoctor)

router.patch("/:id",
    // requireAdmin, 
    doctorController.updateDoctor)

router.delete("/:id",
    // requireAdmin,
    doctorController.deleteDoctor)

router.get("/:id/calendar",
    // requireAdmin,
    doctorController.getDoctorCalendar)




export default router