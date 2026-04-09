import { Router } from "express"
import * as sessionController from "../controllers/session.controller"

const router = Router()

router.post("/start", sessionController.startSession)

router.post("/log", sessionController.addLog)

router.post("/end", sessionController.endSession)

router.get("/", sessionController.getSessions)

router.get("/:id", sessionController.getSessionById)

export default router