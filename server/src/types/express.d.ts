import { AdminRole } from "@prisma/client"

declare global {
  namespace Express {
    interface Request {
      user?: {
        userId: number
        role: AdminRole
      }
    }
  }
}