import { Router } from "express"
import * as deviceController from "../controllers/device.controller"

const router = Router()

router.post("/register", deviceController.registerDevice)

export default router