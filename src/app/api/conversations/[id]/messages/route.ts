import { NextRequest, NextResponse } from "next/server"
import { requireAuth } from "@/lib/auth"
import { db } from "@/lib/db"
import { generateResponse } from "@/lib/ai"

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireAuth(request)
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { id } = await params
    const { content, attachments, generateAI } = await request.json()

    // Verify conversation exists and belongs to user's organization
    const conversation = await db.getConversation(id, user.organizationId)
    if (!conversation) {
      return NextResponse.json(
        { error: "Conversation not found" },
        { status: 404 }
      )
    }

    // Create the agent's message
    const message = await db.createMessage({
      conversationId: id,
      content,
      role: "agent",
      sender: JSON.stringify({
        type: "agent",
        id: user.id,
        name: `${user.firstName} ${user.lastName}`,
      }),
      attachments: attachments || null,
    })

    // Update conversation
    await db.updateConversation(id, {
      status: "active",
      assignedToId: user.id,
      aiHandled: false,
      lastMessageAt: new Date(),
      lastMessageBy: "agent",
    })

    // Optionally generate an AI-suggested response
    let aiSuggestion = null
    if (generateAI) {
      try {
        const aiContent = await generateResponse(
          id,
          user.organizationId,
          content
        )
        aiSuggestion = { content: aiContent }
      } catch (err) {
        console.error("AI suggestion generation failed:", err)
        // Non-fatal — just skip the suggestion
      }
    }

    return NextResponse.json({ message, aiSuggestion }, { status: 201 })
  } catch (error: any) {
    console.error("Create message error:", error)
    return NextResponse.json(
      { error: error.message || "Failed to create message" },
      { status: 500 }
    )
  }
}
