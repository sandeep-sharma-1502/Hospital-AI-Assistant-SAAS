import { Router } from "express";
import * as slotController from "../controllers/slot.controller";
import adminAuth from "../middlewares/admin-auth.middleware";

const router = Router();

/**
 * ----------------------------------------
 * PUBLIC ROUTES
 * ----------------------------------------
 */

/**
 * Get slots for a specific doctor
 * Example:
 * GET /slots?doctorId=5&date=2026-03-15
 */
router.get(
  "/",
  slotController.getSlots
);

/**
 * Get available slots across doctors
 * Example:
 * GET /slots/available?department=cardiology&date=2026-03-15
 */
router.get(
  "/available",
  slotController.getAvailableSlots
);

/**
 * AI Smart Slot Search
 * POST /slots/ai-search
 */
router.post(
  "/ai-search",
  slotController.aiSlotSearch
);

/**
 * ----------------------------------------
 * PROTECTED ROUTES (Require Auth)
 * ----------------------------------------
 */

/**
 * Reserve slot (temporary lock)
 * POST /slots/reserve
 */
router.post(
  "/reserve",
  adminAuth,
  slotController.reserveSlotController
);

/**
 * Release reserved slot manually
 * POST /slots/release
 */
router.post(
  "/release",
  adminAuth,
  slotController.releaseSlot
);

export default router;