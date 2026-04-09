import { validationResult } from "express-validator"
import { Request, Response, NextFunction } from "express"
import { ApiError } from "../utils/api-error"

export const validate = (
  req: Request,
  res: Response,
  next: NextFunction
) => {

  const errors = validationResult(req)

  if (!errors.isEmpty()) {
    throw new ApiError(400, "Validation error", errors.array())
  }

  next()
}