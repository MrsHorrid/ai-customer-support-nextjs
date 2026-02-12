import { NextRequest, NextResponse } from "next/server"
import { requireAuth } from "@/lib/auth"
import { prisma } from "@/lib/db"

export async function PATCH(request: NextRequest) {
  try {
    const user = await requireAuth(request)
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    // Only owners/admins can change settings
    if (!["owner", "admin"].includes(user.role)) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 })
    }

    const widgetConfig = await request.json()

    await prisma.organizationSettings.upsert({
      where: { organizationId: user.organizationId },
      update: { widgetConfig: JSON.stringify(widgetConfig) },
      create: {
        organizationId: user.organizationId,
        apiKey: `key_${crypto.randomUUID().replace(/-/g, "")}`,
        widgetConfig: JSON.stringify(widgetConfig),
      },
    })

    return NextResponse.json({ success: true })
  } catch (error: any) {
    console.error("Save widget settings error:", error)
    return NextResponse.json(
      { error: error.message || "Failed to save settings" },
      { status: 500 }
    )
  }
}
