import { jwtVerify, SignJWT } from "jose"
import { cookies } from "next/headers"
import { db } from "./db"

const secret = new TextEncoder().encode(
  process.env.JWT_SECRET || "your-secret-key-change-this-in-production"
)

export async function verifyAuth(token: string) {
  try {
    const verified = await jwtVerify(token, secret)
    return verified.payload as any
  } catch (err) {
    return null
  }
}

export async function getSession() {
  const cookieStore = await cookies()
  const token = cookieStore.get("auth-token")?.value

  if (!token) return null

  const payload = await verifyAuth(token)
  if (!payload) return null

  const user = await db.getUser(payload.id)
  return user
}

export async function createToken(userId: string, email: string) {
  return new SignJWT({ id: userId, email })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(secret)
}

// Middleware to check authentication
export async function requireAuth(request: Request) {
  const authHeader = request.headers.get("authorization")
  const token = authHeader?.replace("Bearer ", "")

  if (!token) {
    return null
  }

  const payload = await verifyAuth(token)
  if (!payload) return null

  const user = await db.getUser(payload.id)
  if (!user || !user.isActive) return null

  return user
}
