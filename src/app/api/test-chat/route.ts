import { NextRequest, NextResponse } from "next/server"
import { requireAuth } from "@/lib/auth"
import { chatCompletion, chatCompletionStream, getAIConfig } from "@/lib/ai"
import { buildAgentContext, contextToMessages } from "@/lib/agent-engine"

export async function POST(request: NextRequest) {
  try {
    const user = await requireAuth(request)
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { messages, overrideConfig, stream: useStream } = await request.json()

    if (!messages || !Array.isArray(messages) || messages.length === 0) {
      return NextResponse.json(
        { error: "Messages array required" },
        { status: 400 }
      )
    }

    // Full OpenClaw context protocol
    const context = await buildAgentContext({
      organizationId: user.organizationId,
      currentMessages: messages,
    })

    const { model: defaultModel, temperature: defaultTemp } = await getAIConfig(
      user.organizationId
    )

    // Allow override from the test UI
    const model = overrideConfig?.model || defaultModel
    const temperature = overrideConfig?.temperature ?? defaultTemp

    // Build the full message array (system prompt + conversation history)
    const fullMessages = contextToMessages(context)

    // Streaming mode
    if (useStream) {
      const nimStream = await chatCompletionStream(fullMessages, {
        model,
        temperature,
      })

      return new Response(nimStream, {
        headers: {
          "Content-Type": "text/plain; charset=utf-8",
          "Cache-Control": "no-cache",
          Connection: "keep-alive",
        },
      })
    }

    // Non-streaming fallback
    const response = await chatCompletion(fullMessages, {
      model,
      temperature,
    })

    return NextResponse.json({
      message: response,
      config: { model, temperature },
    })
  } catch (error: any) {
    console.error("Test chat error:", error)
    return NextResponse.json(
      { error: error.message || "AI request failed" },
      { status: 500 }
    )
  }
}
