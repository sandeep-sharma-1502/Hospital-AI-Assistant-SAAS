import { body } from "express-validator"

export const createDoctorValidator = [

  body("name")
    .notEmpty()
    .withMessage("Name is required"),

  body("departmentId")
    .notEmpty()
    .isInt()
    .withMessage("Department is required"),

  body("specialization")
    .notEmpty()
    .withMessage("Specialization is required"),

  body("experienceYears")
    .notEmpty()
    .isInt()
    .withMessage("Experience is required"),

  body("qualification")
    .notEmpty()
    .withMessage("Qualification is required"),

  body("slotDuration")
    .notEmpty()
    .isInt()
    .withMessage("Slot duration required"),

  body("phone")
    .notEmpty()
    .isMobilePhone("any")
    .withMessage("Phone required")

]