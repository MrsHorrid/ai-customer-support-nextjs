import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/db"
import { generateResponse } from "@/lib/ai"
import { hashCustomerId } from "@/lib/agent-engine"

export async function POST(request: NextRequest) {
  try {
    const { token, conversationId, message } = await request.json()

    if (!token || !conversationId || !message) {
      return NextResponse.json(
        { error: "Missing required fields: token, conversationId, message" },
        { status: 400 }
      )
    }

    // Verify widget token
    const settings = await prisma.organizationSettings.findUnique({
      where: { apiKey: token },
    })

    if (!settings || !settings.widgetEnabled) {
      return NextResponse.json(
        { error: "Invalid or disabled widget" },
        { status: 404 }
      )
    }

    // Verify conversation belongs to this organization
    const conversation = await prisma.conversation.findFirst({
      where: { id: conversationId, organizationId: settings.organizationId },
    })

    if (!conversation) {
      return NextResponse.json(
        { error: "Conversation not found" },
        { status: 404 }
      )
    }

    // Hash the customer identifier for memory lookup
    const customerId = conversation.customerEmail
      ? hashCustomerId(conversation.customerEmail)
      : null

    // Save the user's message
    await prisma.message.create({
      data: {
        conversationId,
        content: message,
        role: "user",
        sender: JSON.stringify({
          type: "user",
          name: conversation.customerName || "Visitor",
        }),
      },
    })

    // Generate AI response via OpenClaw context protocol + NVIDIA NIM
    const aiResponseContent = await generateResponse(
      conversationId,
      settings.organizationId,
      message,
      customerId
    )

    // Save the AI response
    const aiMessage = await prisma.message.create({
      data: {
        conversationId,
        content: aiResponseContent,
        role: "assistant",
        sender: JSON.stringify({
          type: "assistant",
          name: "AI Assistant",
        }),
      },
    })

    // Update conversation metadata
    await prisma.conversation.update({
      where: { id: conversationId },
      data: {
        lastMessageAt: new Date(),
        lastMessageBy: "assistant",
        aiHandled: true,
      },
    })

    return NextResponse.json({
      message: {
        id: aiMessage.id,
        content: aiMessage.content,
        role: aiMessage.role,
        createdAt: aiMessage.createdAt,
      },
    })
  } catch (error: any) {
    console.error("Widget chat error:", error)

    // Return a friendly fallback message on AI failure
    return NextResponse.json({
      message: {
        id: "error",
        content:
          "I'm sorry, I'm having trouble processing your request right now. Please try again in a moment, or I can connect you with a human agent.",
        role: "assistant",
        createdAt: new Date(),
      },
    })
  }
}
