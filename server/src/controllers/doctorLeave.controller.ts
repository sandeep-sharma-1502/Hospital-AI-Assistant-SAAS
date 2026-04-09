import { Request, Response } from "express"
import * as leaveService from "../services/doctorLeave.service"
import { asyncHandler } from "../utils/async-handler"
import { ApiResponse } from "../utils/api-response"

export const createLeave = asyncHandler(async (req: Request, res: Response) => {

  const leave = await leaveService.createLeave(req.body)

  return res.status(201).json(
    new ApiResponse(201, leave, "Doctor leave created")
  )
})

export const getLeaves = asyncHandler(async (req: Request, res: Response) => {

  const doctorId = Number(req.params.doctorId)

  if (isNaN(doctorId)) {
    return res.status(400).json({
      success: false,
      message: "Invalid doctor id"
    })
  }

  const leaves = await leaveService.getLeaves(doctorId)

  return res.status(200).json(
    new ApiResponse(200, leaves)
  )
})

export const deleteLeave = asyncHandler(async (req: Request, res: Response) => {

  const id = Number(req.params.id)

  if (isNaN(id)) {
    return res.status(400).json({
      success: false,
      message: "Invalid leave id"
    })
  }

  await leaveService.deleteLeave(id)

  return res.status(200).json(
    new ApiResponse(200, null, "Leave deleted")
  )
})

export const updateLeave = asyncHandler(async (req: Request, res: Response) => {

  const id = Number(req.params.id)

  if (isNaN(id)) {
    return res.status(400).json({
      success: false,
      message: "Invalid leave id"
    })
  }

  const updatedLeave = await leaveService.updateLeave(id, req.body)

  return res.status(200).json(
    new ApiResponse(200, updatedLeave, "Leave updated successfully")
  )
})