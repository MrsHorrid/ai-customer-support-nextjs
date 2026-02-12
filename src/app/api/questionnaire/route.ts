import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'
import { requireAuth } from '@/lib/auth'
import { generateSystemPrompt } from '@/lib/prompt-generator'
import { initializeAgentSoul } from '@/lib/agent-engine'

export async function POST(request: NextRequest) {
  try {
    const user = await requireAuth(request)
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    const body = await request.json()

    const {
      businessName,
      industry,
      description,
      expectedCustomerVolume,
      supportFeatures,
      agentTone,
      brandVoiceGuidelines,
      languages,
      integrationChannels,
      existingSystems,
    } = body

    // Generate system prompt from questionnaire
    const generatedSystemPrompt = generateSystemPrompt({
      businessName,
      industry,
      description,
      supportFeatures,
      agentTone,
      brandVoiceGuidelines,
      languages,
    })

    // Save or update questionnaire
    const questionnaire = await prisma.questionnaire.upsert({
      where: { organizationId: user.organizationId },
      update: {
        businessName,
        industry,
        description,
        expectedCustomerVolume,
        supportFeatures: JSON.stringify(supportFeatures),
        agentTone,
        brandVoiceGuidelines,
        languages: JSON.stringify(languages || ['en']),
        integrationChannels: JSON.stringify(integrationChannels),
        existingSystems,
        generatedSystemPrompt,
        completed: true,
      },
      create: {
        organizationId: user.organizationId,
        businessName,
        industry,
        description,
        expectedCustomerVolume,
        supportFeatures: JSON.stringify(supportFeatures),
        agentTone,
        brandVoiceGuidelines,
        languages: JSON.stringify(languages || ['en']),
        integrationChannels: JSON.stringify(integrationChannels),
        existingSystems,
        generatedSystemPrompt,
        completed: true,
      },
    })

    // Also push the generated prompt into OrganizationSettings.aiConfig
    // so the AI service (src/lib/ai.ts) actually uses it
    await prisma.organizationSettings.upsert({
      where: { organizationId: user.organizationId },
      update: {
        aiConfig: JSON.stringify({
          model: process.env.NVIDIA_NIM_MODEL || 'meta/llama-3.1-8b-instruct',
          temperature: 0.7,
          systemPrompt: generatedSystemPrompt,
        }),
      },
      create: {
        organizationId: user.organizationId,
        apiKey: `key_${crypto.randomUUID().replace(/-/g, '')}`,
        aiConfig: JSON.stringify({
          model: process.env.NVIDIA_NIM_MODEL || 'meta/llama-3.1-8b-instruct',
          temperature: 0.7,
          systemPrompt: generatedSystemPrompt,
        }),
      },
    })

    // Initialize the Agent Soul (OpenClaw-style personality layer)
    await initializeAgentSoul(user.organizationId, {
      businessName,
      agentTone,
      brandVoiceGuidelines,
      supportFeatures: JSON.stringify(supportFeatures),
      languages: JSON.stringify(languages || ['en']),
    })

    return NextResponse.json({
      success: true,
      questionnaire: {
        ...questionnaire,
        supportFeatures: JSON.parse(questionnaire.supportFeatures),
        integrationChannels: JSON.parse(questionnaire.integrationChannels),
        languages: JSON.parse(questionnaire.languages),
      },
    })
  } catch (error: any) {
    console.error('Error saving questionnaire:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to save questionnaire' },
      { status: 400 }
    )
  }
}

export async function GET(request: NextRequest) {
  try {
    const user = await requireAuth(request)
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const questionnaire = await prisma.questionnaire.findUnique({
      where: { organizationId: user.organizationId },
    })

    if (!questionnaire) {
      return NextResponse.json(
        { completed: false },
        { status: 200 }
      )
    }

    return NextResponse.json({
      completed: questionnaire.completed,
      questionnaire: {
        ...questionnaire,
        supportFeatures: JSON.parse(questionnaire.supportFeatures),
        integrationChannels: JSON.parse(questionnaire.integrationChannels),
        languages: JSON.parse(questionnaire.languages),
      },
    })
  } catch (error: any) {
    console.error('Error fetching questionnaire:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to fetch questionnaire' },
      { status: 400 }
    )
  }
}
