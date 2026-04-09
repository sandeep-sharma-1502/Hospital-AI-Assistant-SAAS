import { Request, Response } from "express"
import * as deviceService from "../services/device.service"

export const registerDevice = async (req: Request, res: Response) => {

  try {

    const device = await deviceService.registerDeviceToken(req.body)

    return res.json({
      success: true,
      data: device
    })

  } catch (error) {

    console.error("Device registration error:", error)

    return res.status(400).json({
      success: false,
      message: (error as Error).message
    })

  }

}