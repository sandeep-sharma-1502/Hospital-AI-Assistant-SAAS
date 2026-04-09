import { Request, Response } from "express"
import prisma from "../config/prisma"
import * as scheduleService from "../services/schedule.service"

export const getSchedules = async (req: Request, res: Response) => {
  // Returns all schedules across all doctors (admin view)
  const schedules = await prisma.schedule.findMany({
    where: { deletedAt: null },
    orderBy: { dayOfWeek: "asc" }
  })
  res.json({ success: true, data: schedules })
}

export const getDoctorSchedules = async (req: Request, res: Response) => {

  const doctorId = Number(req.params.doctorId)

  const schedules = await scheduleService.getDoctorSchedules(doctorId)

  res.json({
    success: true,
    data: schedules
  })

}

export const createSchedule = async (req: Request, res: Response) => {

  const schedule = await scheduleService.createSchedule(req.body)

  res.status(201).json({
    success: true,
    data: schedule
  })

}

export const updateSchedule = async (req: Request, res: Response) => {

  const id = Number(req.params.id)

  const schedule = await scheduleService.updateSchedule(id, req.body)

  res.json({
    success: true,
    data: schedule
  })

}

export const deleteSchedule = async (req: Request, res: Response) => {

  const id = Number(req.params.id)

  await scheduleService.deleteSchedule(id)

  res.json({
    success: true
  })

}