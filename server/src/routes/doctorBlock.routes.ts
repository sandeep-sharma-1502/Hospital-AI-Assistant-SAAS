import { Router } from "express"
import * as doctorBlockController from "../controllers/doctorBlock.controller"

import adminAuth from "../middlewares/admin-auth.middleware"

import { validate } from "../utils/validate"

import {
  createDoctorBlockValidator,
  updateDoctorBlockValidator
} from "../validators/doctorBlock.validation"

const router = Router()

/**
 * Get all blocks for a doctor
 * GET /api/v1/admin/doctor-blocks/doctor/:doctorId
 */
router.get(
  "/doctor/:doctorId",
  adminAuth,
  doctorBlockController.getDoctorBlocks
)

/**
 * Create doctor block
 * POST /api/v1/admin/doctor-blocks
 */
router.post(
  "/",
  adminAuth,
  ...createDoctorBlockValidator,
  validate,
  doctorBlockController.createDoctorBlock
)

/**
 * Update doctor block
 * PATCH /api/v1/admin/doctor-blocks/:id
 */
router.patch(
  "/:id",
  adminAuth,
  ...updateDoctorBlockValidator,
  validate,
  doctorBlockController.updateDoctorBlock
)
/**
 * Delete doctor block (soft delete)
 * DELETE /api/v1/admin/doctor-blocks/:id
 */
router.delete(
  "/:id",
  adminAuth,
  doctorBlockController.deleteDoctorBlock
)

export default router