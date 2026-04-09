import { Router } from "express"
import * as leaveController from "../controllers/doctorLeave.controller"
import adminAuth from "../middlewares/admin-auth.middleware"

const router = Router()

/**
 * Create doctor leave
 */
router.post(
  "/",
  adminAuth,
  leaveController.createLeave
)

/**
 * Get leaves by doctor
 */
router.get(
  "/doctor/:doctorId",
  adminAuth,
  leaveController.getLeaves
)

/**
 * Delete leave
 */
router.delete(
  "/:id",
  adminAuth,
  leaveController.deleteLeave
)

router.put(
  "/:id",
  adminAuth,
  leaveController.updateLeave
)

export default router