import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/db"

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const token = searchParams.get("token")

    if (!token) {
      return NextResponse.json(
        { error: "Widget token required" },
        { status: 400 }
      )
    }

    // Look up the organization by widget token (stored in apiKey field)
    const settings = await prisma.organizationSettings.findUnique({
      where: { apiKey: token },
      include: { organization: true },
    })

    if (!settings || !settings.widgetEnabled) {
      return NextResponse.json(
        { error: "Invalid or disabled widget" },
        { status: 404 }
      )
    }

    // Parse widget config
    let widgetConfig = {
      primaryColor: "#2563eb",
      greeting: "Hi there! How can we help you today?",
      agentName: "AI Assistant",
      position: "bottom-right",
    }

    if (settings.widgetConfig) {
      try {
        widgetConfig = { ...widgetConfig, ...JSON.parse(settings.widgetConfig) }
      } catch {
        // Use defaults
      }
    }

    return NextResponse.json({
      organizationId: settings.organizationId,
      name: settings.organization.name,
      config: widgetConfig,
    })
  } catch (error: any) {
    console.error("Widget init error:", error)
    return NextResponse.json(
      { error: "Failed to initialize widget" },
      { status: 500 }
    )
  }
}
