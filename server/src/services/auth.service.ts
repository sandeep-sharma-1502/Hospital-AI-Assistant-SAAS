import prisma from "../config/prisma"
import { comparePassword } from "../utils/password"
import { signAccessToken } from "../utils/jwt"
import { ApiError } from "../utils/api-error"

export async function login(email: string, password: string) {
  const user = await prisma.adminUser.findUnique({
    where: { email }
  })

  if (!user) {
    throw new ApiError(401, "Invalid credentials")
  }

  if (!user.isActive) {
    throw new ApiError(403, "Account disabled")
  }

  if (user.lockedUntil && user.lockedUntil > new Date()) {
    throw new ApiError(403, "Account locked")
  }

  const validPassword = await comparePassword(
    password,
    user.passwordHash
  )

  if (!validPassword) {
    throw new ApiError(401, "Invalid credentials")
  }

  const token = signAccessToken({
    userId: user.id,
    role: user.role
  })

  await prisma.adminUser.update({
    where: { id: user.id },
    data: {
      lastLoginAt: new Date()
    }
  })

  return {
    token,
    user
  }
}   