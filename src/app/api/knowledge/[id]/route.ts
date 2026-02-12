import { NextRequest, NextResponse } from "next/server"
import { requireAuth } from "@/lib/auth"
import { db } from "@/lib/db"
import { prisma } from "@/lib/db"

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireAuth(request)
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { id } = await params
    const updates = await request.json()

    // Verify ownership
    const item = await prisma.knowledgeItem.findFirst({
      where: { id, organizationId: user.organizationId },
    })
    if (!item) {
      return NextResponse.json(
        { error: "Knowledge item not found" },
        { status: 404 }
      )
    }

    const updated = await db.updateKnowledgeItem(id, updates)
    return NextResponse.json(updated)
  } catch (error: any) {
    console.error("Update knowledge item error:", error)
    return NextResponse.json(
      { error: error.message || "Failed to update knowledge item" },
      { status: 500 }
    )
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireAuth(request)
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { id } = await params

    // Verify ownership
    const item = await prisma.knowledgeItem.findFirst({
      where: { id, organizationId: user.organizationId },
    })
    if (!item) {
      return NextResponse.json(
        { error: "Knowledge item not found" },
        { status: 404 }
      )
    }

    await db.deleteKnowledgeItem(id)
    return NextResponse.json({ success: true })
  } catch (error: any) {
    console.error("Delete knowledge item error:", error)
    return NextResponse.json(
      { error: error.message || "Failed to delete knowledge item" },
      { status: 500 }
    )
  }
}
