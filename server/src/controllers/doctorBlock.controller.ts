import { Request, Response } from "express"
import * as doctorBlockService from "../services/doctorBlock.service"
import { asyncHandler } from "../utils/async-handler"
import { ApiResponse } from "../utils/api-response"

export const getDoctorBlocks = asyncHandler(async (req: Request, res: Response) => {

  const doctorId = Number(req.params.doctorId)

  const blocks = await doctorBlockService.getDoctorBlocks(doctorId)

  res.status(200).json(
    new ApiResponse(200, blocks)
  )

})

export const createDoctorBlock = asyncHandler(async (req: Request, res: Response) => {

  const block = await doctorBlockService.createDoctorBlock(req.body)

  res.status(201).json(
    new ApiResponse(201, block, "Doctor block created")
  )

})

export const updateDoctorBlock = asyncHandler(async (req: Request, res: Response) => {

  const id = Number(req.params.id)

  const block = await doctorBlockService.updateDoctorBlock(id, req.body)

  res.status(200).json(
    new ApiResponse(200, block, "Doctor block updated")
  )

})

export const deleteDoctorBlock = asyncHandler(async (req: Request, res: Response) => {

  const id = Number(req.params.id)

  await doctorBlockService.deleteDoctorBlock(id)

  res.status(200).json(
    new ApiResponse(200, null, "Doctor block deleted")
  )

})