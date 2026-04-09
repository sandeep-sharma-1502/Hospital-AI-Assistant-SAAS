import { Router } from "express"
import * as patientController from "../controllers/patient.controller"

const router = Router()

router.post("/", patientController.createPatient)

router.get("/", patientController.getPatients)  

router.get("/:id", patientController.getPatientById)

router.put("/:id", patientController.updatePatient)

router.delete("/:id", patientController.deletePatient)

router.get("/:id/appointments", patientController.getPatientAppointments)

export default router