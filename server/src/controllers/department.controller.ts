import { Request, Response } from "express"
import slugify from "slugify"
import * as departmentService from "../services/department.service"
import { asyncHandler } from "../utils/async-handler"
import { ApiResponse } from "../utils/api-response"

export const getDepartments = asyncHandler(async (req: Request, res: Response) => {

  const departments = await departmentService.getDepartments()

  res.json(new ApiResponse(200, departments, "Departments fetched"))
})

export const getDepartmentById = asyncHandler(async (req: Request, res: Response) => {

  const id = Number(req.params.id)

  const department = await departmentService.getDepartmentById(id)

  res.json(new ApiResponse(200, department, "Department fetched"))
})

export const createDepartment = asyncHandler(async (req: Request, res: Response) => {

  const { name, code, description } = req.body

  const baseSlug = slugify(name, { lower: true })
  const slug = `${baseSlug}-${Date.now()}`

  const department = await departmentService.createDepartment({
    name,
    code,
    slug,
    description
  })

  res.json(new ApiResponse(201, department, "Department created"))
})

export const updateDepartment = asyncHandler(async (req: Request, res: Response) => {

  const id = Number(req.params.id)

  const department = await departmentService.updateDepartment(id, req.body)

  res.json(new ApiResponse(200, department, "Department updated"))
})

export const deleteDepartment = asyncHandler(async (req: Request, res: Response) => {

  const id = Number(req.params.id)

  await departmentService.deleteDepartment(id)

  res.json(new ApiResponse(200, {}, "Department deleted"))
})