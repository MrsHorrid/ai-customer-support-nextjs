import { NextRequest, NextResponse } from "next/server"
import { requireAuth } from "@/lib/auth"
import { db } from "@/lib/db"

export async function GET(request: NextRequest) {
  try {
    const user = await requireAuth(request)
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const items = await db.getKnowledgeItems(user.organizationId)
    return NextResponse.json(items)
  } catch (error: any) {
    console.error("Get knowledge items error:", error)
    return NextResponse.json(
      { error: error.message || "Failed to get knowledge items" },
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

    const { title, content, type, category } = await request.json()

    if (!title || !content) {
      return NextResponse.json(
        { error: "Title and content required" },
        { status: 400 }
      )
    }

    const item = await db.createKnowledgeItem({
      organizationId: user.organizationId,
      title,
      content,
      type: type || "doc",
      category: category || "general",
    })

    return NextResponse.json(item, { status: 201 })
  } catch (error: any) {
    console.error("Create knowledge item error:", error)
    return NextResponse.json(
      { error: error.message || "Failed to create knowledge item" },
      { status: 500 }
    )
  }
}
