import { body } from "express-validator"

/**
 * Create Doctor Block Validator
 */
export const createDoctorBlockValidator = [
  body("doctorId")
    .notEmpty()
    .withMessage("Doctor ID is required")
    .isInt()
    .withMessage("Doctor ID must be an integer"),

  body("startTime")
    .notEmpty()
    .withMessage("Start time is required")
    .isString()
    .withMessage("Start time must be valid format"),

  body("endTime")
    .notEmpty()
    .withMessage("End time is required")
    .isString()
    .withMessage("End time must be valid format"),

  body("reason")
    .optional()
    .isString()
    .withMessage("Reason must be string")
]

/**
 * Update Doctor Block Validator
 */
export const updateDoctorBlockValidator = [
  body("startTime")
    .optional()
    .isString()
    .withMessage("Start time must be valid format"),

  body("endTime")
    .optional()
    .isString()
    .withMessage("End time must be valid format"),

  body("reason")
    .optional()
    .isString()
    .withMessage("Reason must be string")
]