import { NextRequest, NextResponse } from "next/server"
import { requireAuth } from "@/lib/auth"
import { prisma } from "@/lib/db"

export async function GET(request: NextRequest) {
  try {
    const user = await requireAuth(request)
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const settings = await prisma.organizationSettings.findUnique({
      where: { organizationId: user.organizationId },
    })

    let telegramConfig = null
    if (settings?.widgetConfig) {
      try {
        const parsed = JSON.parse(settings.widgetConfig)
        if (parsed.telegram) telegramConfig = parsed.telegram
      } catch {}
    }

    return NextResponse.json({
      connected: !!telegramConfig?.botToken,
      config: telegramConfig
        ? { botUsername: telegramConfig.botUsername, connected: true }
        : null,
    })
  } catch (error: any) {
    console.error("Get telegram config error:", error)
    return NextResponse.json(
      { error: error.message || "Failed to get Telegram config" },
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

    if (!["owner", "admin"].includes(user.role)) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 })
    }

    const { botToken } = await request.json()

    if (!botToken) {
      return NextResponse.json(
        { error: "Bot token is required" },
        { status: 400 }
      )
    }

    // Verify the bot token with Telegram API
    const verifyRes = await fetch(
      `https://api.telegram.org/bot${botToken}/getMe`
    )
    const verifyData = await verifyRes.json()

    if (!verifyData.ok) {
      return NextResponse.json(
        { error: "Invalid Telegram bot token" },
        { status: 400 }
      )
    }

    const botUsername = verifyData.result.username

    // Set up webhook pointing to our API
    const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"
    const settings = await prisma.organizationSettings.findUnique({
      where: { organizationId: user.organizationId },
    })

    const webhookUrl = `${appUrl}/api/integrations/telegram/webhook?key=${settings?.apiKey}`

    await fetch(
      `https://api.telegram.org/bot${botToken}/setWebhook?url=${encodeURIComponent(webhookUrl)}`
    )

    // Save telegram config
    const existingConfig = settings?.widgetConfig
      ? JSON.parse(settings.widgetConfig)
      : {}

    await prisma.organizationSettings.upsert({
      where: { organizationId: user.organizationId },
      update: {
        widgetConfig: JSON.stringify({
          ...existingConfig,
          telegram: { botToken, botUsername, connectedAt: new Date() },
        }),
      },
      create: {
        organizationId: user.organizationId,
        apiKey: `key_${crypto.randomUUID().replace(/-/g, "")}`,
        widgetConfig: JSON.stringify({
          telegram: { botToken, botUsername, connectedAt: new Date() },
        }),
      },
    })

    return NextResponse.json({
      success: true,
      botUsername,
      message: `Bot @${botUsername} connected successfully!`,
    })
  } catch (error: any) {
    console.error("Save telegram config error:", error)
    return NextResponse.json(
      { error: error.message || "Failed to connect Telegram" },
      { status: 500 }
    )
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const user = await requireAuth(request)
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const settings = await prisma.organizationSettings.findUnique({
      where: { organizationId: user.organizationId },
    })

    if (settings?.widgetConfig) {
      const config = JSON.parse(settings.widgetConfig)
      if (config.telegram?.botToken) {
        // Remove webhook
        await fetch(
          `https://api.telegram.org/bot${config.telegram.botToken}/deleteWebhook`
        )
      }
      delete config.telegram
      await prisma.organizationSettings.update({
        where: { organizationId: user.organizationId },
        data: { widgetConfig: JSON.stringify(config) },
      })
    }

    return NextResponse.json({ success: true })
  } catch (error: any) {
    console.error("Disconnect telegram error:", error)
    return NextResponse.json(
      { error: error.message || "Failed to disconnect" },
      { status: 500 }
    )
  }
}
