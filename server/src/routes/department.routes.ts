import { Router } from "express"
import * as departmentController from "../controllers/department.controller"
import { createDepartmentValidator } from "../validators/department.validation"
import { validate } from "../middlewares/validate.middleware"

const router = Router()

router.get("/", departmentController.getDepartments)

router.get("/:id", departmentController.getDepartmentById)

router.post(
  "/",
  createDepartmentValidator,
  validate,
  departmentController.createDepartment
)

router.patch("/:id", departmentController.updateDepartment)

router.delete("/:id", departmentController.deleteDepartment)

export default router