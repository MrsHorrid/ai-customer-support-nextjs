import { NextResponse } from "next/server"

// Legacy route - redirects to /api/auth/register
export async function POST(req: Request) {
  return NextResponse.json(
    { error: "This endpoint has been moved. Please use /api/auth/register" },
    { status: 410 }
  )
}
