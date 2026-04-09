import { Request, Response } from "express"
import * as doctorService from "../services/doctor.service"
import { asyncHandler } from "../utils/async-handler"
import { ApiResponse } from "../utils/api-response"
import slugify from "slugify"


export const getDoctors = asyncHandler(async (req: Request, res: Response) => {

  const doctors = await doctorService.getDoctors(req.query)

  return res
    .status(200)
    .json(new ApiResponse(200, doctors))

})


export const getDoctorById = asyncHandler(async (req: Request, res: Response) => {

  const id = Number(req.params.id)

  if (isNaN(id)) {
    return res.status(400).json({
      success: false,
      message: "Invalid doctor id"
    })
  }

  const doctor = await doctorService.getDoctorById(id)

  return res
    .status(200)
    .json(new ApiResponse(200, doctor))

})


export const createDoctor = asyncHandler(async (req: Request, res: Response) => {

  const data = req.body

  // slug generate
  data.slug = slugify(data.name + "-" + Date.now(), {
    lower: true,
    strict: true
  })

  const doctor = await doctorService.createDoctor(data)

  return res
    .status(201)
    .json(new ApiResponse(201, doctor, "Doctor created successfully"))

})


export const updateDoctor = asyncHandler(async (req: Request, res: Response) => {

  const id = Number(req.params.id)

  if (isNaN(id)) {
    return res.status(400).json({
      success: false,
      message: "Invalid doctor id"
    })
  }

  const data = req.body

  if (data.name) {
    data.slug = slugify(data.name, {
      lower: true,
      strict: true
    })
  }

  const doctor = await doctorService.updateDoctor(id, data)

  return res
    .status(200)
    .json(new ApiResponse(200, doctor, "Doctor updated"))

})


export const deleteDoctor = asyncHandler(async (req: Request, res: Response) => {

  const id = Number(req.params.id)

  if (isNaN(id)) {
    return res.status(400).json({
      success: false,
      message: "Invalid doctor id"
    })
  }

  await doctorService.deleteDoctor(id)

  return res
    .status(200)
    .json(new ApiResponse(200, null, "Doctor deleted"))

})

export const getDoctorCalendar = async (
  req: Request,
  res: Response
) => {

  try {

    const doctorId = Number(req.params.id)
    const { date } = req.query

    if (!doctorId || !date) {
      return res.status(400).json({
        success: false,
        message: "doctorId and date are required"
      })
    }

    const calendar = await doctorService.getDoctorCalendar(
      doctorId,
      date as string
    )

    return res.json({
      success: true,
      data: calendar
    })

  } catch (error) {

    console.error("Doctor calendar error:", error)

    return res.status(500).json({
      success: false,
      message: "Failed to fetch doctor calendar"
    })

  }

}