import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/db"

export async function POST(request: NextRequest) {
  try {
    const { token, customerEmail, customerName } = await request.json()

    if (!token) {
      return NextResponse.json(
        { error: "Widget token required" },
        { status: 400 }
      )
    }

    // Look up organization by widget token
    const settings = await prisma.organizationSettings.findUnique({
      where: { apiKey: token },
    })

    if (!settings || !settings.widgetEnabled) {
      return NextResponse.json(
        { error: "Invalid or disabled widget" },
        { status: 404 }
      )
    }

    // Create a new conversation
    const conversation = await prisma.conversation.create({
      data: {
        organizationId: settings.organizationId,
        customerEmail: customerEmail || null,
        customerName: customerName || "Website Visitor",
        status: "active",
        subject: "Widget Chat",
        aiHandled: true,
        lastMessageAt: new Date(),
        lastMessageBy: "system",
      },
    })

    return NextResponse.json({
      conversationId: conversation.id,
    })
  } catch (error: any) {
    console.error("Widget conversation error:", error)
    return NextResponse.json(
      { error: "Failed to create conversation" },
      { status: 500 }
    )
  }
}
