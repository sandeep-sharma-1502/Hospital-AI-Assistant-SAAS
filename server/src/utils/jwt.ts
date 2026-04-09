import jwt from "jsonwebtoken"

const JWT_SECRET = process.env.JWT_SECRET!

export function signAccessToken(payload: any) {
  return jwt.sign(payload, JWT_SECRET, {
    expiresIn: "7d"
  })
}

export function verifyAccessToken(token: string) {
  return jwt.verify(token, JWT_SECRET)
}