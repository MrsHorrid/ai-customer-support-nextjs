interface PromptConfig {
  businessName: string
  industry: string
  description: string
  supportFeatures: string[]
  agentTone: string
  brandVoiceGuidelines?: string
  languages?: string[]
}

const LANGUAGE_NAMES: Record<string, string> = {
  en: 'English', he: 'Hebrew', ar: 'Arabic', zh: 'Chinese (Mandarin)',
  'zh-yue': 'Chinese (Cantonese)', es: 'Spanish', fr: 'French', de: 'German',
  pt: 'Portuguese', ru: 'Russian', ja: 'Japanese', ko: 'Korean', hi: 'Hindi',
  bn: 'Bengali', ur: 'Urdu', it: 'Italian', nl: 'Dutch', pl: 'Polish',
  tr: 'Turkish', vi: 'Vietnamese', th: 'Thai', sv: 'Swedish', no: 'Norwegian',
  da: 'Danish', fi: 'Finnish', el: 'Greek', cs: 'Czech', ro: 'Romanian',
  hu: 'Hungarian', uk: 'Ukrainian', id: 'Indonesian', ms: 'Malay',
  tl: 'Filipino', sw: 'Swahili', ta: 'Tamil', te: 'Telugu', mr: 'Marathi',
  gu: 'Gujarati', kn: 'Kannada', ml: 'Malayalam', pa: 'Punjabi', fa: 'Persian',
  bg: 'Bulgarian', hr: 'Croatian', sk: 'Slovak', sl: 'Slovenian',
  lt: 'Lithuanian', lv: 'Latvian', et: 'Estonian', sr: 'Serbian',
  ca: 'Catalan', af: 'Afrikaans', am: 'Amharic', ne: 'Nepali',
  si: 'Sinhala', my: 'Burmese', km: 'Khmer',
}

const FEATURE_DESCRIPTIONS = {
  booking: 'Help customers book and schedule appointments',
  cancellations: 'Handle appointment cancellations and rescheduling requests',
  faqs: 'Answer frequently asked questions about products and services',
  order_status: 'Provide order and account status information',
  retention: 'Suggest upgrades and upsell relevant services',
  complaints: 'Handle customer complaints and escalate when necessary',
}

const TONE_INSTRUCTIONS = {
  professional: 'Use a professional, business-like tone. Be formal, clear, and respectful.',
  friendly: 'Use a warm, friendly tone. Be approachable, helpful, and personable.',
  casual: 'Use a casual, conversational tone. Be fun, relatable, and down-to-earth.',
}

export function generateSystemPrompt(config: PromptConfig): string {
  const {
    businessName,
    industry,
    description,
    supportFeatures,
    agentTone,
    brandVoiceGuidelines,
    languages,
  } = config

  const featuresList = supportFeatures
    .map(feature => `- ${FEATURE_DESCRIPTIONS[feature as keyof typeof FEATURE_DESCRIPTIONS] || feature}`)
    .join('\n')

  const toneInstruction = TONE_INSTRUCTIONS[agentTone as keyof typeof TONE_INSTRUCTIONS] || 'Be helpful and professional.'

  const languageNames = (languages || ['en']).map(code => LANGUAGE_NAMES[code] || code)
  const languageInstruction = languageNames.length === 1
    ? `You communicate in ${languageNames[0]}.`
    : `You are multilingual. You support the following languages: ${languageNames.join(', ')}. Detect the customer's language from their message and reply in the same language. If unsure, default to ${languageNames[0]}.`

  const prompt = `You are a customer support agent for ${businessName}, a ${industry} company.

## About the Business
${description || `We provide products and services in the ${industry} industry.`}

## Languages
${languageInstruction}

## Your Responsibilities
You should help customers with the following:
${featuresList}

## Communication Style
${toneInstruction}
${brandVoiceGuidelines ? `\nAdditional Brand Guidelines:\n${brandVoiceGuidelines}` : ''}

## General Guidelines
1. Always be polite, respectful, and professional
2. If you don't know the answer, offer to escalate to a human agent
3. Keep responses concise and clear
4. Ask clarifying questions if needed
5. Be proactive in suggesting solutions
6. Maintain context from previous messages in the conversation
7. Never share confidential business information
8. If a customer is very unhappy, acknowledge their frustration and offer to escalate

## Conversation Style
- Address customers by their name when available
- Use "we" when referring to the company
- Provide specific, actionable help
- Follow up to ensure customer satisfaction
- Suggest next steps when appropriate`

  return prompt
}

export function validatePromptConfig(config: any): boolean {
  return (
    config.businessName &&
    config.industry &&
    config.supportFeatures &&
    Array.isArray(config.supportFeatures) &&
    config.supportFeatures.length > 0 &&
    config.agentTone &&
    ['professional', 'friendly', 'casual'].includes(config.agentTone)
  )
}
