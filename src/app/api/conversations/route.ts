import { NextRequest, NextResponse } from "next/server"
import { requireAuth } from "@/lib/auth"
import { db, prisma } from "@/lib/db"

export async function GET(request: NextRequest) {
  try {
    const user = await requireAuth(request)
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const status = searchParams.get("status") || undefined
    const assignedTo = searchParams.get("assignedTo") || undefined
    const page = parseInt(searchParams.get("page") || "1")
    const limit = parseInt(searchParams.get("limit") || "20")

    const filters: any = {
      skip: (page - 1) * limit,
      take: limit,
    }

    if (status) filters.status = status
    if (assignedTo === "me") {
      filters.assignedToId = user.id
    } else if (assignedTo) {
      filters.assignedToId = assignedTo
    }

    const conversations = await db.getConversations(user.organizationId, filters)
    const total = await prisma.conversation.count({
      where: { organizationId: user.organizationId },
    })

    return NextResponse.json({
      conversations,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit),
      },
    })
  } catch (error: any) {
    console.error("Get conversations error:", error)
    return NextResponse.json(
      { error: error.message || "Failed to get conversations" },
      { status: 500 }
    )
  }
}

export async function POST(request: NextRequest) {
  try {
    const user = await requireAuth(request)
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { customerEmail, customerName, subject } = await request.json()

    const conversation = await db.createConversation({
      organizationId: user.organizationId,
      customerEmail,
      customerName,
      subject,
      status: "active",
    })

    return NextResponse.json(conversation, { status: 201 })
  } catch (error: any) {
    console.error("Create conversation error:", error)
    return NextResponse.json(
      { error: error.message || "Failed to create conversation" },
      { status: 500 }
    )
  }
}
