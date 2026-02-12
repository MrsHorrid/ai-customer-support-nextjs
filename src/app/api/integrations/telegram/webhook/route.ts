import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/db"
import { generateResponse } from "@/lib/ai"
import { hashCustomerId } from "@/lib/agent-engine"

export async function POST(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const apiKey = searchParams.get("key")

    if (!apiKey) {
      return NextResponse.json({ error: "Missing key" }, { status: 400 })
    }

    // Find organization by API key
    const settings = await prisma.organizationSettings.findUnique({
      where: { apiKey },
    })

    if (!settings) {
      return NextResponse.json({ error: "Invalid key" }, { status: 404 })
    }

    // Parse Telegram update
    const update = await request.json()
    const message = update.message

    if (!message?.text || !message.chat) {
      return NextResponse.json({ ok: true }) // Ignore non-text messages
    }

    const chatId = message.chat.id
    const userText = message.text
    const userName =
      message.from?.first_name || message.from?.username || "Telegram User"

    // Hash the Telegram chat ID for customer memory
    const customerId = hashCustomerId(`telegram:${chatId}`)

    // Skip bot commands like /start
    if (userText === "/start") {
      const telegramConfig = settings.widgetConfig
        ? JSON.parse(settings.widgetConfig)?.telegram
        : null
      const botToken = telegramConfig?.botToken
      if (botToken) {
        await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            chat_id: chatId,
            text: "Hi! I'm your AI support assistant. How can I help you today?",
          }),
        })
      }
      return NextResponse.json({ ok: true })
    }

    // Find or create conversation for this Telegram chat
    let conversation = await prisma.conversation.findFirst({
      where: {
        organizationId: settings.organizationId,
        customerEmail: `telegram:${chatId}`,
        status: "active",
      },
    })

    if (!conversation) {
      conversation = await prisma.conversation.create({
        data: {
          organizationId: settings.organizationId,
          customerEmail: `telegram:${chatId}`,
          customerName: userName,
          status: "active",
          subject: "Telegram Chat",
          aiHandled: true,
          lastMessageAt: new Date(),
          lastMessageBy: "user",
        },
      })
    }

    // Save user message
    await prisma.message.create({
      data: {
        conversationId: conversation.id,
        content: userText,
        role: "user",
        sender: JSON.stringify({ type: "user", name: userName }),
      },
    })

    // Generate AI response via OpenClaw context protocol + NVIDIA NIM
    const aiResponse = await generateResponse(
      conversation.id,
      settings.organizationId,
      userText,
      customerId
    )

    // Save AI response
    await prisma.message.create({
      data: {
        conversationId: conversation.id,
        content: aiResponse,
        role: "assistant",
        sender: JSON.stringify({ type: "assistant", name: "AI Assistant" }),
      },
    })

    // Update conversation
    await prisma.conversation.update({
      where: { id: conversation.id },
      data: { lastMessageAt: new Date(), lastMessageBy: "assistant" },
    })

    // Send reply via Telegram
    const telegramConfig = settings.widgetConfig
      ? JSON.parse(settings.widgetConfig)?.telegram
      : null
    const botToken = telegramConfig?.botToken

    if (botToken) {
      await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          chat_id: chatId,
          text: aiResponse,
        }),
      })
    }

    return NextResponse.json({ ok: true })
  } catch (error: any) {
    console.error("Telegram webhook error:", error)
    return NextResponse.json({ ok: true }) // Always 200 to Telegram
  }
}
