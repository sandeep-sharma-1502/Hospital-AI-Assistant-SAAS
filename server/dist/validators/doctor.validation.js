"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.createDoctorValidator = void 0;
const express_validator_1 = require("express-validator");
exports.createDoctorValidator = [
    (0, express_validator_1.body)("name")
        .notEmpty()
        .withMessage("Name is required"),
    (0, express_validator_1.body)("departmentId")
        .notEmpty()
        .isInt()
        .withMessage("Department is required"),
    (0, express_validator_1.body)("specialization")
        .notEmpty()
        .withMessage("Specialization is required"),
    (0, express_validator_1.body)("experienceYears")
        .notEmpty()
        .isInt()
        .withMessage("Experience is required"),
    (0, express_validator_1.body)("qualification")
        .notEmpty()
        .withMessage("Qualification is required"),
    (0, express_validator_1.body)("slotDuration")
        .notEmpty()
        .isInt()
        .withMessage("Slot duration required"),
    (0, express_validator_1.body)("phone")
        .notEmpty()
        .isMobilePhone("any")
        .withMessage("Phone required")
];
