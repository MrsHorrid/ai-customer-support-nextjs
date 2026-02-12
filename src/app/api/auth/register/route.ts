import { NextRequest, NextResponse } from "next/server"
import bcrypt from "bcryptjs"
import { db, prisma } from "@/lib/db"
import { createToken } from "@/lib/auth"

export async function POST(request: NextRequest) {
  try {
    const { email, password, firstName, lastName, organizationName } = await request.json()

    // Validate input
    if (!email || !password || !organizationName) {
      return NextResponse.json(
        { error: "Missing required fields" },
        { status: 400 }
      )
    }

    // Check if user exists
    const existingUser = await db.getUserByEmail(email)
    if (existingUser) {
      return NextResponse.json(
        { error: "Email already registered" },
        { status: 400 }
      )
    }

    // Create organization
    const slug = organizationName.toLowerCase().replace(/[^a-z0-9]/g, "-")
    const organization = await db.createOrganization({
      name: organizationName,
      slug: `${slug}-${Date.now()}`,
    })

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10)

    // Create user as owner
    const user = await db.createUser({
      email,
      password: hashedPassword,
      firstName: firstName || "",
      lastName: lastName || "",
      role: "owner",
      organizationId: organization.id,
    })

    // Generate token
    const token = await createToken(user.id, user.email)

    const response = NextResponse.json(
      {
        token,
        user: {
          id: user.id,
          email: user.email,
          firstName: user.firstName,
          lastName: user.lastName,
          role: user.role,
          organizationId: organization.id,
        },
      },
      { status: 201 }
    )

    response.cookies.set({
      name: "auth-token",
      value: token,
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      maxAge: 7 * 24 * 60 * 60, // 7 days
    })

    return response
  } catch (error: any) {
    console.error("Register error:", error)
    return NextResponse.json(
      { error: error.message || "Registration failed" },
      { status: 500 }
    )
  }
}
