import { Request, Response, NextFunction } from "express"
import { ApiError } from "../utils/api-error"

export const errorHandler = (
  err: ApiError,
  req: Request,
  res: Response,
  next: NextFunction
) => {

  const statusCode = err.statusCode || 500

  return res.status(statusCode).json({
    success: false,
    message: err.message,
    errors: err.errors || []
  })
}