"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.updateDoctorBlockValidator = exports.createDoctorBlockValidator = void 0;
const express_validator_1 = require("express-validator");
/**
 * Create Doctor Block Validator
 */
exports.createDoctorBlockValidator = [
    (0, express_validator_1.body)("doctorId")
        .notEmpty()
        .withMessage("Doctor ID is required")
        .isInt()
        .withMessage("Doctor ID must be an integer"),
    (0, express_validator_1.body)("startTime")
        .notEmpty()
        .withMessage("Start time is required")
        .isString()
        .withMessage("Start time must be valid format"),
    (0, express_validator_1.body)("endTime")
        .notEmpty()
        .withMessage("End time is required")
        .isString()
        .withMessage("End time must be valid format"),
    (0, express_validator_1.body)("reason")
        .optional()
        .isString()
        .withMessage("Reason must be string")
];
/**
 * Update Doctor Block Validator
 */
exports.updateDoctorBlockValidator = [
    (0, express_validator_1.body)("startTime")
        .optional()
        .isString()
        .withMessage("Start time must be valid format"),
    (0, express_validator_1.body)("endTime")
        .optional()
        .isString()
        .withMessage("End time must be valid format"),
    (0, express_validator_1.body)("reason")
        .optional()
        .isString()
        .withMessage("Reason must be string")
];
