"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.createDepartmentValidator = void 0;
const express_validator_1 = require("express-validator");
exports.createDepartmentValidator = [
    (0, express_validator_1.body)("name")
        .notEmpty()
        .withMessage("Department name is required"),
    (0, express_validator_1.body)("code")
        .notEmpty()
        .withMessage("Department code is required"),
    (0, express_validator_1.body)("description")
        .optional()
        .isString()
];
