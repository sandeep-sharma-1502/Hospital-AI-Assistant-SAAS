import { Request, Response } from "express"
import { checkHealth } from "../services/health.service"

export const healthCheck = async (req: Request, res: Response) => {

  const health = await checkHealth()

  res.status(200).json({
    success: true,
    data: health
  })

}