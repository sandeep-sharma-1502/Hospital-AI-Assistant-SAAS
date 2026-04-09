import { Request, Response, NextFunction } from "express"
import { verifyAccessToken } from "../utils/jwt"

export function adminAuth(
  req: Request,
  res: Response,
  next: NextFunction
) {
  const header = req.headers.authorization

  if (!header) {
    return res.status(401).json({
      message: "Unauthorized2"
    })
  }

  const token = header.split(" ")[1]

  try {
    const decoded = verifyAccessToken(token)

    req.user = decoded as any

    next()
  } catch (error) {
    return res.status(401).json({
      message: "Invalid token"
    })
  }
}