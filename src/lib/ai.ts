import { prisma } from "./db"

// NVIDIA NIM API configuration
const NIM_API_URL =
  process.env.NVIDIA_NIM_BASE_URL ||
  "https://integrate.api.nvidia.com/v1/chat/completions"
const NIM_API_KEY = process.env.NVIDIA_NIM_API_KEY || ""
const DEFAULT_MODEL =
  process.env.NVIDIA_NIM_MODEL || "meta/llama-3.1-8b-instruct"

interface ChatMessage {
  role: "system" | "user" | "assistant"
  content: string
}

interface NIMChoice {
  index: number
  message: {
    role: string
    content: string | null
    reasoning_content?: string | null
  }
  finish_reason: string
}

interface NIMResponse {
  id: string
  object: string
  created: number
  model: string
  choices: NIMChoice[]
  usage: { prompt_tokens: number; completion_tokens: number; total_tokens: number }
}

// Models that use "Thinking mode" by default and need it disabled for fast responses
const THINKING_MODELS = [
  "moonshotai/kimi-k2.5",
  "z-ai/glm4.7",
  "deepseek-ai/deepseek-r1",
]

// Timeout for NVIDIA NIM API calls (120 seconds — cold starts on free tier can take a while)
const NIM_TIMEOUT_MS = 120_000

/**
 * Strip <think>...</think> blocks that some reasoning models embed in content.
 * Also strips any leading/trailing whitespace left behind.
 */
function stripThinkingTags(text: string): string {
  // Remove <think>...</think> blocks (single-line and multi-line)
  return text.replace(/<think>[\s\S]*?<\/think>/gi, "").trim()
}

/**
 * Internal helper to build the request body for NIM.
 */
function buildNIMBody(
  messages: ChatMessage[],
  model: string,
  temperature: number,
  maxTokens: number,
  stream: boolean
): Record<string, any> {
  const isThinkingModel = THINKING_MODELS.some((m) => model.includes(m))

  const body: Record<string, any> = {
    model,
    messages,
    temperature: isThinkingModel ? Math.max(temperature, 0.6) : temperature,
    max_tokens: maxTokens,
    top_p: 0.95,
    stream,
  }

  // NOTE: Do NOT set `thinking: { type: "disabled" }` — it causes Kimi K2.5
  // to return content: null. Instead, let thinking models think internally;
  // we only expose the `content` field (not `reasoning_content`) to the user.

  return body
}

/**
 * Internal helper to handle NIM API error responses.
 */
async function handleNIMError(response: Response): Promise<never> {
  const errorText = await response.text()
  let errorData: any = {}
  try {
    errorData = JSON.parse(errorText)
  } catch {
    errorData = { raw: errorText }
  }
  console.error("NVIDIA NIM API error:", response.status, JSON.stringify(errorData, null, 2))
  const errMsg =
    errorData?.error?.message ||
    errorData?.detail ||
    errorData?.message ||
    errorData?.raw ||
    "Unknown error"
  throw new Error(`NVIDIA NIM API error (${response.status}): ${errMsg}`)
}

/**
 * Call NVIDIA NIM chat completion API (non-streaming).
 * NIM is OpenAI-compatible so the request/response format is the same.
 * Thinking models (Kimi K2.5, GLM-4.7, DeepSeek R1) get special handling.
 * Includes a 60-second timeout to prevent indefinite hangs.
 */
export async function chatCompletion(
  messages: ChatMessage[],
  options: {
    model?: string
    temperature?: number
    maxTokens?: number
  } = {}
): Promise<string> {
  const { model = DEFAULT_MODEL, temperature = 0.7, maxTokens = 4096 } = options

  if (!NIM_API_KEY) {
    throw new Error(
      "NVIDIA NIM API key not configured. Set NVIDIA_NIM_API_KEY in your environment."
    )
  }

  const body = buildNIMBody(messages, model, temperature, maxTokens, false)

  // Abort after timeout to prevent hanging forever
  const controller = new AbortController()
  const timeoutId = setTimeout(() => controller.abort(), NIM_TIMEOUT_MS)

  try {
    const response = await fetch(NIM_API_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${NIM_API_KEY}`,
      },
      body: JSON.stringify(body),
      signal: controller.signal,
    })

    if (!response.ok) {
      await handleNIMError(response)
    }

    const data: NIMResponse = await response.json()

    if (!data.choices?.length) {
      console.error("NVIDIA NIM empty choices:", JSON.stringify(data, null, 2))
      throw new Error("No response from NVIDIA NIM API")
    }

    const choice = data.choices[0]

    // ONLY use content — never expose reasoning_content to customers
    const rawContent = choice.message.content || ""
    const content = stripThinkingTags(rawContent)

    if (!content) {
      console.error("NVIDIA NIM empty content:", JSON.stringify(data, null, 2))
      throw new Error("Empty response from NVIDIA NIM API")
    }

    return content
  } catch (err: any) {
    if (err.name === "AbortError") {
      throw new Error(
        `NVIDIA NIM API timed out after ${NIM_TIMEOUT_MS / 1000}s. The model may be cold-starting — try again in a moment.`
      )
    }
    throw err
  } finally {
    clearTimeout(timeoutId)
  }
}

/**
 * Call NVIDIA NIM chat completion API with **streaming** enabled.
 * Returns a ReadableStream of text chunks for progressive display.
 * Used by the test-chat page for a better UX.
 */
export async function chatCompletionStream(
  messages: ChatMessage[],
  options: {
    model?: string
    temperature?: number
    maxTokens?: number
  } = {}
): Promise<ReadableStream<Uint8Array>> {
  const { model = DEFAULT_MODEL, temperature = 0.7, maxTokens = 4096 } = options

  if (!NIM_API_KEY) {
    throw new Error(
      "NVIDIA NIM API key not configured. Set NVIDIA_NIM_API_KEY in your environment."
    )
  }

  const body = buildNIMBody(messages, model, temperature, maxTokens, true)

  const controller = new AbortController()
  const timeoutId = setTimeout(() => controller.abort(), NIM_TIMEOUT_MS)

  const response = await fetch(NIM_API_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${NIM_API_KEY}`,
    },
    body: JSON.stringify(body),
    signal: controller.signal,
  }).catch((err) => {
    clearTimeout(timeoutId)
    if (err.name === "AbortError") {
      throw new Error(
        `NVIDIA NIM API timed out after ${NIM_TIMEOUT_MS / 1000}s. The model may be cold-starting — try again in a moment.`
      )
    }
    throw err
  })

  clearTimeout(timeoutId)

  if (!response.ok) {
    await handleNIMError(response)
  }

  if (!response.body) {
    throw new Error("No response body from NVIDIA NIM API (streaming)")
  }

  // Transform the SSE stream from NVIDIA into plain text chunks.
  // IMPORTANT: Only emit delta.content — never delta.reasoning_content.
  // Also filter out <think>...</think> blocks that some models embed in content.
  const encoder = new TextEncoder()
  const decoder = new TextDecoder()
  const nimBody = response.body

  return new ReadableStream<Uint8Array>({
    async start(ctrl) {
      const reader = nimBody.getReader()
      let sseBuffer = ""
      // State for filtering <think> tags mid-stream
      let insideThinkBlock = false
      let tagBuffer = "" // buffer partial tags like "<thi" across chunks

      try {
        while (true) {
          const { done, value } = await reader.read()
          if (done) break

          sseBuffer += decoder.decode(value, { stream: true })
          const lines = sseBuffer.split("\n")
          sseBuffer = lines.pop() || "" // keep incomplete line in buffer

          for (const line of lines) {
            const trimmed = line.trim()
            if (!trimmed || !trimmed.startsWith("data: ")) continue
            const payload = trimmed.slice(6)
            if (payload === "[DONE]") {
              ctrl.close()
              return
            }
            try {
              const parsed = JSON.parse(payload)
              // ONLY use delta.content — reasoning_content is internal thinking
              const delta = parsed.choices?.[0]?.delta?.content || ""
              if (!delta) continue

              // Filter <think>...</think> blocks from the content stream
              let text = tagBuffer + delta
              tagBuffer = ""
              let output = ""

              let i = 0
              while (i < text.length) {
                if (insideThinkBlock) {
                  // Look for </think>
                  const closeIdx = text.indexOf("</think>", i)
                  if (closeIdx !== -1) {
                    insideThinkBlock = false
                    i = closeIdx + 8 // skip past </think>
                  } else {
                    // Might have a partial </think> at the end — buffer it
                    const partialClose = findPartialTag(text, i, "</think>")
                    if (partialClose >= 0) {
                      tagBuffer = text.slice(partialClose)
                    }
                    break
                  }
                } else {
                  // Look for <think>
                  const openIdx = text.indexOf("<think>", i)
                  if (openIdx !== -1) {
                    output += text.slice(i, openIdx) // emit text before tag
                    insideThinkBlock = true
                    i = openIdx + 7 // skip past <think>
                  } else {
                    // Check for partial <think> at the end of the chunk
                    const partialOpen = findPartialTag(text, i, "<think>")
                    if (partialOpen >= 0) {
                      output += text.slice(i, partialOpen)
                      tagBuffer = text.slice(partialOpen)
                      break
                    } else {
                      output += text.slice(i)
                      break
                    }
                  }
                }
              }

              if (output) {
                ctrl.enqueue(encoder.encode(output))
              }
            } catch {
              // Malformed JSON chunk — skip
            }
          }
        }

        // Flush any remaining tagBuffer (it wasn't a real tag)
        if (tagBuffer && !insideThinkBlock) {
          ctrl.enqueue(encoder.encode(tagBuffer))
        }

        ctrl.close()
      } catch (err) {
        ctrl.error(err)
      }
    },
  })
}

/**
 * Check if the end of `text` starting from `fromIdx` contains a partial
 * match of `tag`. Returns the index where the partial match starts, or -1.
 * Example: text="Hello <thi", tag="<think>" → returns index of '<'
 */
function findPartialTag(text: string, fromIdx: number, tag: string): number {
  // Check progressively shorter suffixes of `text` against prefixes of `tag`
  const remaining = text.slice(fromIdx)
  for (let len = Math.min(remaining.length, tag.length - 1); len >= 1; len--) {
    if (remaining.slice(-len) === tag.slice(0, len)) {
      return text.length - len
    }
  }
  return -1
}

/**
 * Build the system prompt from the organization's knowledge base + AI config.
 * @deprecated Use buildAgentContext() from agent-engine.ts instead for full OpenClaw context.
 * Kept for backward compatibility with simpler use cases.
 */
export async function buildSystemPrompt(organizationId: string): Promise<string> {
  // Delegate to the new agent engine
  const { buildAgentContext, contextToMessages } = await import("./agent-engine")
  const context = await buildAgentContext({ organizationId })
  const messages = contextToMessages(context)
  return messages[0]?.content || "You are a helpful customer support assistant."
}

/**
 * Get the AI model/temperature config for an organization.
 */
export async function getAIConfig(organizationId: string) {
  const settings = await prisma.organizationSettings.findUnique({
    where: { organizationId },
  })

  let model = DEFAULT_MODEL
  let temperature = 0.7

  if (settings?.aiConfig) {
    try {
      const aiConfig = JSON.parse(settings.aiConfig)
      if (aiConfig.model) model = aiConfig.model
      if (aiConfig.temperature !== undefined) temperature = aiConfig.temperature
    } catch {
      // Use defaults
    }
  }

  return { model, temperature }
}

/**
 * Generate an AI response for a conversation using the full OpenClaw context protocol.
 * Loads: Agent Soul → Customer Memory → Agent Memory → Knowledge Base → Skills → History
 */
export async function generateResponse(
  conversationId: string,
  organizationId: string,
  userMessage: string,
  customerId?: string | null
): Promise<string> {
  const { buildAgentContext, contextToMessages, extractAndStoreMemory } = await import("./agent-engine")
  const { model, temperature } = await getAIConfig(organizationId)

  // Full OpenClaw context protocol
  const context = await buildAgentContext({
    organizationId,
    customerId: customerId || null,
    conversationId,
  })

  const messages = contextToMessages(context, userMessage)

  // Call NVIDIA NIM
  const response = await chatCompletion(messages, { model, temperature })

  // Extract and store memory (non-blocking)
  extractAndStoreMemory(organizationId, customerId || null, userMessage, response, conversationId)
    .catch((err) => console.error("Memory extraction failed (non-fatal):", err))

  return response
}
