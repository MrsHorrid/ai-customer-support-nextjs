'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { useAuth } from '@/contexts/AuthContext'
import { apiClient } from '@/lib/api'
import { Bot, ArrowRight, CheckCircle } from 'lucide-react'
import toast from 'react-hot-toast'

interface QuestionnaireData {
  businessName: string
  industry: string
  description: string
  expectedCustomerVolume: string
  languages: string[]
  supportFeatures: string[]
  agentTone: string
  brandVoiceGuidelines: string
  integrationChannels: string[]
  existingSystems: string
}

const LANGUAGES = [
  { code: 'en', name: 'English' },
  { code: 'he', name: 'Hebrew (עברית)' },
  { code: 'ar', name: 'Arabic (العربية)' },
  { code: 'zh', name: 'Chinese — Mandarin (中文)' },
  { code: 'zh-yue', name: 'Chinese — Cantonese (粵語)' },
  { code: 'es', name: 'Spanish (Español)' },
  { code: 'fr', name: 'French (Français)' },
  { code: 'de', name: 'German (Deutsch)' },
  { code: 'pt', name: 'Portuguese (Português)' },
  { code: 'ru', name: 'Russian (Русский)' },
  { code: 'ja', name: 'Japanese (日本語)' },
  { code: 'ko', name: 'Korean (한국어)' },
  { code: 'hi', name: 'Hindi (हिन्दी)' },
  { code: 'bn', name: 'Bengali (বাংলা)' },
  { code: 'ur', name: 'Urdu (اردو)' },
  { code: 'it', name: 'Italian (Italiano)' },
  { code: 'nl', name: 'Dutch (Nederlands)' },
  { code: 'pl', name: 'Polish (Polski)' },
  { code: 'tr', name: 'Turkish (Türkçe)' },
  { code: 'vi', name: 'Vietnamese (Tiếng Việt)' },
  { code: 'th', name: 'Thai (ไทย)' },
  { code: 'sv', name: 'Swedish (Svenska)' },
  { code: 'no', name: 'Norwegian (Norsk)' },
  { code: 'da', name: 'Danish (Dansk)' },
  { code: 'fi', name: 'Finnish (Suomi)' },
  { code: 'el', name: 'Greek (Ελληνικά)' },
  { code: 'cs', name: 'Czech (Čeština)' },
  { code: 'ro', name: 'Romanian (Română)' },
  { code: 'hu', name: 'Hungarian (Magyar)' },
  { code: 'uk', name: 'Ukrainian (Українська)' },
  { code: 'id', name: 'Indonesian (Bahasa Indonesia)' },
  { code: 'ms', name: 'Malay (Bahasa Melayu)' },
  { code: 'tl', name: 'Filipino (Tagalog)' },
  { code: 'sw', name: 'Swahili (Kiswahili)' },
  { code: 'ta', name: 'Tamil (தமிழ்)' },
  { code: 'te', name: 'Telugu (తెలుగు)' },
  { code: 'mr', name: 'Marathi (मराठी)' },
  { code: 'gu', name: 'Gujarati (ગુજરાતી)' },
  { code: 'kn', name: 'Kannada (ಕನ್ನಡ)' },
  { code: 'ml', name: 'Malayalam (മലയാളം)' },
  { code: 'pa', name: 'Punjabi (ਪੰਜਾਬੀ)' },
  { code: 'fa', name: 'Persian (فارسی)' },
  { code: 'bg', name: 'Bulgarian (Български)' },
  { code: 'hr', name: 'Croatian (Hrvatski)' },
  { code: 'sk', name: 'Slovak (Slovenčina)' },
  { code: 'sl', name: 'Slovenian (Slovenščina)' },
  { code: 'lt', name: 'Lithuanian (Lietuvių)' },
  { code: 'lv', name: 'Latvian (Latviešu)' },
  { code: 'et', name: 'Estonian (Eesti)' },
  { code: 'sr', name: 'Serbian (Српски)' },
  { code: 'ca', name: 'Catalan (Català)' },
  { code: 'af', name: 'Afrikaans' },
  { code: 'am', name: 'Amharic (አማርኛ)' },
  { code: 'ne', name: 'Nepali (नेपाली)' },
  { code: 'si', name: 'Sinhala (සිංහල)' },
  { code: 'my', name: 'Burmese (မြန်မာ)' },
  { code: 'km', name: 'Khmer (ខ្មែរ)' },
]

const SUPPORT_FEATURES = [
  { id: 'booking', label: 'Appointment Booking' },
  { id: 'cancellations', label: 'Cancellations & Rescheduling' },
  { id: 'faqs', label: 'Answer FAQs' },
  { id: 'order_status', label: 'Order/Account Status' },
  { id: 'retention', label: 'Customer Retention & Upsell' },
  { id: 'complaints', label: 'Handle Complaints' },
]

const AGENT_TONES = [
  { id: 'professional', label: 'Professional' },
  { id: 'friendly', label: 'Friendly & Warm' },
  { id: 'casual', label: 'Casual & Fun' },
]

const INTEGRATION_CHANNELS = [
  { id: 'discord', label: 'Discord' },
  { id: 'whatsapp', label: 'WhatsApp' },
  { id: 'website', label: 'Website Chat' },
  { id: 'email', label: 'Email' },
  { id: 'slack', label: 'Slack' },
  { id: 'telegram', label: 'Telegram' },
]

export default function OnboardPage() {
  const router = useRouter()
  const { user, loading: authLoading } = useAuth()
  const [loading, setLoading] = useState(false)
  const [step, setStep] = useState(1)
  const [formData, setFormData] = useState<QuestionnaireData>({
    businessName: '',
    industry: '',
    description: '',
    expectedCustomerVolume: '',
    languages: ['en'],
    supportFeatures: [],
    agentTone: '',
    brandVoiceGuidelines: '',
    integrationChannels: [],
    existingSystems: '',
  })
  const [langSearch, setLangSearch] = useState('')

  if (authLoading) {
    return (
      <div className="flex h-screen items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="h-12 w-12 rounded-full border-4 border-blue-200 border-t-blue-600 animate-spin mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading...</p>
        </div>
      </div>
    )
  }

  if (!user) {
    router.push('/login')
    return null
  }

  const toggleLanguage = (code: string) => {
    setFormData(prev => ({
      ...prev,
      languages: prev.languages.includes(code)
        ? prev.languages.filter(c => c !== code)
        : [...prev.languages, code]
    }))
  }

  const filteredLanguages = LANGUAGES.filter(lang =>
    lang.name.toLowerCase().includes(langSearch.toLowerCase()) ||
    lang.code.toLowerCase().includes(langSearch.toLowerCase())
  )

  const toggleFeature = (featureId: string) => {
    setFormData(prev => ({
      ...prev,
      supportFeatures: prev.supportFeatures.includes(featureId)
        ? prev.supportFeatures.filter(id => id !== featureId)
        : [...prev.supportFeatures, featureId]
    }))
  }

  const toggleChannel = (channelId: string) => {
    setFormData(prev => ({
      ...prev,
      integrationChannels: prev.integrationChannels.includes(channelId)
        ? prev.integrationChannels.filter(id => id !== channelId)
        : [...prev.integrationChannels, channelId]
    }))
  }

  const handleSubmit = async () => {
    if (!formData.businessName.trim()) {
      toast.error('Please enter your business name')
      return
    }
    if (!formData.industry.trim()) {
      toast.error('Please select an industry')
      return
    }
    if (formData.supportFeatures.length === 0) {
      toast.error('Please select at least one support feature')
      return
    }
    if (!formData.agentTone) {
      toast.error('Please select an agent tone')
      return
    }

    setLoading(true)
    try {
      await apiClient.post('/questionnaire', formData)
      toast.success('Setup complete!')
      router.push('/dashboard')
    } catch (error: any) {
      toast.error(error.message || 'Failed to save questionnaire')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
      <div className="max-w-2xl mx-auto px-6 py-12">
        {/* Header */}
        <div className="text-center mb-12">
          <div className="flex justify-center mb-4">
            <Bot className="h-12 w-12 text-blue-600" />
          </div>
          <h1 className="text-3xl font-bold text-gray-900 mb-2">
            Let's Set Up Your AI Agent
          </h1>
          <p className="text-gray-600">
            Answer a few questions to customize your support agent
          </p>
        </div>

        {/* Progress Bar */}
        <div className="mb-8">
          <div className="flex justify-between items-center mb-4">
            <div className="flex gap-2">
              {[1, 2, 3, 4].map(num => (
                <div
                  key={num}
                  className={`h-2 flex-1 rounded-full ${
                    num <= step ? 'bg-blue-600' : 'bg-gray-300'
                  }`}
                />
              ))}
            </div>
            <span className="text-sm text-gray-600">Step {step} of 4</span>
          </div>
        </div>

        {/* Form Container */}
        <div className="bg-white rounded-lg shadow-lg p-8 min-h-96">
          {/* Step 1: Business Basics */}
          {step === 1 && (
            <div className="space-y-6">
              <div>
                <h2 className="text-2xl font-bold text-gray-900 mb-6">Business Information</h2>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Business Name *
                </label>
                <input
                  type="text"
                  value={formData.businessName}
                  onChange={e => setFormData(prev => ({ ...prev, businessName: e.target.value }))}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="e.g., Acme Support"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Industry *
                </label>
                <input
                  type="text"
                  value={formData.industry}
                  onChange={e => setFormData(prev => ({ ...prev, industry: e.target.value }))}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="e.g., SaaS, Ecommerce, Healthcare"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  What does your business do?
                </label>
                <textarea
                  value={formData.description}
                  onChange={e => setFormData(prev => ({ ...prev, description: e.target.value }))}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  rows={4}
                  placeholder="Describe your products/services..."
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Expected Customer Support Volume per Month *
                </label>
                <select
                  value={formData.expectedCustomerVolume}
                  onChange={e => setFormData(prev => ({ ...prev, expectedCustomerVolume: e.target.value }))}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value="">Select volume...</option>
                  <option value="0-100">0-100 customers</option>
                  <option value="100-1k">100-1,000 customers</option>
                  <option value="1k-10k">1,000-10,000 customers</option>
                  <option value="10k+">10,000+ customers</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Languages your agent should support *
                </label>
                {/* Selected languages */}
                <div className="flex flex-wrap gap-2 mb-3">
                  {formData.languages.map(code => {
                    const lang = LANGUAGES.find(l => l.code === code)
                    return (
                      <span
                        key={code}
                        className="inline-flex items-center gap-1 px-3 py-1 bg-blue-100 text-blue-800 rounded-full text-sm"
                      >
                        {lang?.name || code}
                        <button
                          type="button"
                          onClick={() => toggleLanguage(code)}
                          className="text-blue-600 hover:text-blue-900 font-bold"
                        >
                          &times;
                        </button>
                      </span>
                    )
                  })}
                </div>
                {/* Search */}
                <input
                  type="text"
                  value={langSearch}
                  onChange={e => setLangSearch(e.target.value)}
                  placeholder="Search languages..."
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent mb-2"
                />
                {/* Language grid */}
                <div className="max-h-48 overflow-y-auto border border-gray-200 rounded-lg p-2 grid grid-cols-2 gap-1">
                  {filteredLanguages.map(lang => (
                    <label
                      key={lang.code}
                      className={`flex items-center gap-2 px-3 py-1.5 rounded cursor-pointer text-sm hover:bg-gray-50 ${
                        formData.languages.includes(lang.code) ? 'bg-blue-50 font-medium' : ''
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={formData.languages.includes(lang.code)}
                        onChange={() => toggleLanguage(lang.code)}
                        className="w-4 h-4 text-blue-600 rounded"
                      />
                      {lang.name}
                    </label>
                  ))}
                </div>
                <p className="text-xs text-gray-500 mt-1">
                  {formData.languages.length} language{formData.languages.length !== 1 ? 's' : ''} selected
                </p>
              </div>
            </div>
          )}

          {/* Step 2: Support Features */}
          {step === 2 && (
            <div className="space-y-6">
              <div>
                <h2 className="text-2xl font-bold text-gray-900 mb-6">What should your agent handle?</h2>
                <p className="text-gray-600 mb-4">Select all that apply *</p>
              </div>

              <div className="grid grid-cols-1 gap-3">
                {SUPPORT_FEATURES.map(feature => (
                  <label
                    key={feature.id}
                    className="flex items-center p-4 border-2 border-gray-200 rounded-lg cursor-pointer hover:border-blue-400 transition-colors"
                    style={{
                      borderColor: formData.supportFeatures.includes(feature.id) ? '#2563eb' : '',
                      backgroundColor: formData.supportFeatures.includes(feature.id) ? '#eff6ff' : '',
                    }}
                  >
                    <input
                      type="checkbox"
                      checked={formData.supportFeatures.includes(feature.id)}
                      onChange={() => toggleFeature(feature.id)}
                      className="w-5 h-5 text-blue-600 rounded"
                    />
                    <span className="ml-3 font-medium text-gray-900">{feature.label}</span>
                  </label>
                ))}
              </div>
            </div>
          )}

          {/* Step 3: Agent Personality */}
          {step === 3 && (
            <div className="space-y-6">
              <div>
                <h2 className="text-2xl font-bold text-gray-900 mb-6">Agent Personality</h2>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-4">
                  How should your agent communicate? *
                </label>
                <div className="space-y-3">
                  {AGENT_TONES.map(tone => (
                    <label
                      key={tone.id}
                      className="flex items-center p-4 border-2 border-gray-200 rounded-lg cursor-pointer hover:border-blue-400 transition-colors"
                      style={{
                        borderColor: formData.agentTone === tone.id ? '#2563eb' : '',
                        backgroundColor: formData.agentTone === tone.id ? '#eff6ff' : '',
                      }}
                    >
                      <input
                        type="radio"
                        name="agentTone"
                        value={tone.id}
                        checked={formData.agentTone === tone.id}
                        onChange={() => setFormData(prev => ({ ...prev, agentTone: tone.id }))}
                        className="w-5 h-5 text-blue-600"
                      />
                      <span className="ml-3 font-medium text-gray-900">{tone.label}</span>
                    </label>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Any brand voice guidelines?
                </label>
                <textarea
                  value={formData.brandVoiceGuidelines}
                  onChange={e => setFormData(prev => ({ ...prev, brandVoiceGuidelines: e.target.value }))}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  rows={3}
                  placeholder="e.g., Always use first names, avoid jargon..."
                />
              </div>
            </div>
          )}

          {/* Step 4: Integrations */}
          {step === 4 && (
            <div className="space-y-6">
              <div>
                <h2 className="text-2xl font-bold text-gray-900 mb-6">Integrations & Systems</h2>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-4">
                  Where should your agent live? *
                </label>
                <div className="grid grid-cols-1 gap-3">
                  {INTEGRATION_CHANNELS.map(channel => (
                    <label
                      key={channel.id}
                      className="flex items-center p-4 border-2 border-gray-200 rounded-lg cursor-pointer hover:border-blue-400 transition-colors"
                      style={{
                        borderColor: formData.integrationChannels.includes(channel.id) ? '#2563eb' : '',
                        backgroundColor: formData.integrationChannels.includes(channel.id) ? '#eff6ff' : '',
                      }}
                    >
                      <input
                        type="checkbox"
                        checked={formData.integrationChannels.includes(channel.id)}
                        onChange={() => toggleChannel(channel.id)}
                        className="w-5 h-5 text-blue-600 rounded"
                      />
                      <span className="ml-3 font-medium text-gray-900">{channel.label}</span>
                    </label>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Existing systems to connect to?
                </label>
                <input
                  type="text"
                  value={formData.existingSystems}
                  onChange={e => setFormData(prev => ({ ...prev, existingSystems: e.target.value }))}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="e.g., Stripe, Salesforce, custom API..."
                />
              </div>
            </div>
          )}

          {/* Navigation */}
          <div className="mt-8 flex gap-4">
            {step > 1 && (
              <button
                onClick={() => setStep(step - 1)}
                className="px-6 py-2 border border-gray-300 rounded-lg font-medium text-gray-700 hover:bg-gray-50"
              >
                Back
              </button>
            )}
            {step < 4 ? (
              <button
                onClick={() => setStep(step + 1)}
                className="flex-1 bg-blue-600 text-white px-6 py-2 rounded-lg font-medium hover:bg-blue-700 flex items-center justify-center gap-2"
              >
                Next <ArrowRight className="h-4 w-4" />
              </button>
            ) : (
              <button
                onClick={handleSubmit}
                disabled={loading}
                className="flex-1 bg-blue-600 text-white px-6 py-2 rounded-lg font-medium hover:bg-blue-700 flex items-center justify-center gap-2 disabled:opacity-50"
              >
                {loading ? 'Setting up...' : 'Complete Setup'} <CheckCircle className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
