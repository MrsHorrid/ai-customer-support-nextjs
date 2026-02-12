'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { useAuth } from '@/contexts/AuthContext'
import { Layout } from '@/components/Layout'
import { apiClient } from '@/lib/api'
import {
  MessageSquare,
  Users,
  BookOpen,
  Star,
  TrendingUp,
  ArrowRight,
  Bot,
  CheckCircle,
  Circle,
  Send,
  Zap,
  Settings,
  Loader2,
} from 'lucide-react'
import toast from 'react-hot-toast'

interface QuestionnaireData {
  businessName?: string
  industry?: string
  agentTone?: string
  supportFeatures?: string[]
  integrationChannels?: string[]
  languages?: string[]
}

const LANGUAGE_NAMES: Record<string, string> = {
  en: 'English', he: 'Hebrew', ar: 'Arabic', zh: 'Chinese', es: 'Spanish',
  fr: 'French', de: 'German', pt: 'Portuguese', ru: 'Russian', ja: 'Japanese',
  ko: 'Korean', hi: 'Hindi', it: 'Italian', nl: 'Dutch', pl: 'Polish',
  tr: 'Turkish', vi: 'Vietnamese', th: 'Thai', sv: 'Swedish', el: 'Greek',
  uk: 'Ukrainian', id: 'Indonesian', fa: 'Persian', bn: 'Bengali',
}

interface Stats {
  totalConversations: number
  activeConversations: number
  aiResolutionRate: number
  averageSatisfaction: number
}

const FEATURE_LABELS: Record<string, string> = {
  booking: 'Appointment Booking',
  cancellations: 'Cancellations & Rescheduling',
  faqs: 'Answer FAQs',
  order_status: 'Order/Account Status',
  retention: 'Customer Retention & Upsell',
  complaints: 'Handle Complaints',
}

const CHANNEL_LABELS: Record<string, string> = {
  discord: 'Discord',
  whatsapp: 'WhatsApp',
  website: 'Website Chat',
  email: 'Email',
  slack: 'Slack',
  telegram: 'Telegram',
}

export default function DashboardPage() {
  const router = useRouter()
  const { user, loading: authLoading } = useAuth()
  const [stats, setStats] = useState<Stats | null>(null)
  const [questionnaire, setQuestionnaire] = useState<QuestionnaireData | null>(null)
  const [recentConversations, setRecentConversations] = useState<any[]>([])
  const [telegramConnected, setTelegramConnected] = useState(false)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (authLoading) return
    if (!user) {
      router.push('/login')
      return
    }
    loadDashboard()
  }, [authLoading, user, router])

  const loadDashboard = async () => {
    try {
      // Load questionnaire, conversations, and telegram status in parallel
      const [qRes, convRes, tgRes] = await Promise.allSettled([
        apiClient.get('/questionnaire'),
        apiClient.get('/conversations?limit=5'),
        apiClient.get('/integrations/telegram'),
      ])

      // Questionnaire
      if (qRes.status === 'fulfilled') {
        if (!qRes.value.completed) {
          router.push('/onboard')
          return
        }
        setQuestionnaire(qRes.value.questionnaire || null)
      }

      // Conversations
      if (convRes.status === 'fulfilled') {
        const convData = convRes.value
        setRecentConversations(convData.conversations || [])
        setStats({
          totalConversations: convData.pagination?.total || 0,
          activeConversations:
            convData.conversations?.filter((c: any) => c.status === 'active').length || 0,
          aiResolutionRate: 0,
          averageSatisfaction: 0,
        })
      } else {
        setStats({
          totalConversations: 0,
          activeConversations: 0,
          aiResolutionRate: 0,
          averageSatisfaction: 0,
        })
      }

      // Telegram
      if (tgRes.status === 'fulfilled') {
        setTelegramConnected(tgRes.value.connected || false)
      }
    } catch (error) {
      console.error('Dashboard load error:', error)
    } finally {
      setLoading(false)
    }
  }

  if (authLoading || loading) {
    return (
      <Layout>
        <div className="flex h-64 items-center justify-center">
          <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
          <p className="ml-3 text-gray-600">Loading dashboard...</p>
        </div>
      </Layout>
    )
  }

  // Setup checklist based on questionnaire
  const setupSteps = [
    {
      label: 'Set up your AI agent',
      done: !!questionnaire,
      href: '/onboard',
      detail: questionnaire
        ? `${questionnaire.businessName} — ${questionnaire.industry}, ${questionnaire.agentTone} tone`
        : undefined,
    },
    {
      label: 'Test your AI agent',
      done: (stats?.totalConversations || 0) > 0,
      href: '/test-ai',
      detail: 'Chat with your AI to make sure it responds well',
    },
    {
      label: 'Add knowledge base articles',
      done: false, // We'd need to check, but keeping it simple
      href: '/knowledge-base/new',
      detail: 'Train your AI with FAQs and documentation',
    },
    {
      label: 'Connect Telegram',
      done: telegramConnected,
      href: '/integrations',
      detail: telegramConnected ? 'Connected' : 'Link your Telegram bot to go live',
    },
  ]

  const completedSteps = setupSteps.filter(s => s.done).length

  return (
    <Layout>
      <div className="space-y-6">
        {/* Welcome Header */}
        <div>
          <h1 className="text-3xl font-bold text-gray-900">
            {questionnaire?.businessName
              ? `Welcome, ${questionnaire.businessName}`
              : 'Dashboard'}
          </h1>
          <p className="mt-1 text-gray-600">
            {questionnaire?.industry
              ? `${questionnaire.industry} — AI-powered customer support`
              : "Here's what's happening with your support system."}
          </p>
        </div>

        {/* Setup Progress */}
        {completedSteps < setupSteps.length && (
          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold text-gray-900">Getting Started</h2>
              <span className="text-sm text-gray-500">
                {completedSteps}/{setupSteps.length} complete
              </span>
            </div>
            <div className="w-full bg-gray-200 rounded-full h-2 mb-6">
              <div
                className="bg-blue-600 h-2 rounded-full transition-all"
                style={{ width: `${(completedSteps / setupSteps.length) * 100}%` }}
              />
            </div>
            <div className="space-y-3">
              {setupSteps.map((step, i) => (
                <Link
                  key={i}
                  href={step.href}
                  className={`flex items-center gap-3 p-3 rounded-lg border transition-colors ${
                    step.done
                      ? 'border-green-200 bg-green-50'
                      : 'border-gray-200 hover:border-blue-300 hover:bg-blue-50'
                  }`}
                >
                  {step.done ? (
                    <CheckCircle className="h-5 w-5 text-green-600 flex-shrink-0" />
                  ) : (
                    <Circle className="h-5 w-5 text-gray-400 flex-shrink-0" />
                  )}
                  <div className="flex-1 min-w-0">
                    <p
                      className={`text-sm font-medium ${
                        step.done ? 'text-green-800' : 'text-gray-900'
                      }`}
                    >
                      {step.label}
                    </p>
                    {step.detail && (
                      <p className="text-xs text-gray-500 truncate">{step.detail}</p>
                    )}
                  </div>
                  {!step.done && (
                    <ArrowRight className="h-4 w-4 text-gray-400 flex-shrink-0" />
                  )}
                </Link>
              ))}
            </div>
          </div>
        )}

        {/* Agent Config Summary */}
        {questionnaire && (
          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold text-gray-900">Your AI Agent</h2>
              <Link
                href="/onboard"
                className="text-sm text-blue-600 hover:text-blue-700"
              >
                Edit setup
              </Link>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {/* Tone */}
              <div className="bg-gray-50 rounded-lg p-4">
                <p className="text-xs font-medium text-gray-500 uppercase mb-1">Tone</p>
                <p className="text-sm font-bold text-gray-900 capitalize">
                  {questionnaire.agentTone || 'Professional'}
                </p>
              </div>
              {/* Features */}
              <div className="bg-gray-50 rounded-lg p-4">
                <p className="text-xs font-medium text-gray-500 uppercase mb-1">
                  Handles
                </p>
                <p className="text-sm text-gray-900">
                  {questionnaire.supportFeatures
                    ?.slice(0, 3)
                    .map(f => FEATURE_LABELS[f] || f)
                    .join(', ')}
                  {(questionnaire.supportFeatures?.length || 0) > 3 &&
                    ` +${(questionnaire.supportFeatures?.length || 0) - 3} more`}
                </p>
              </div>
              {/* Languages */}
              <div className="bg-gray-50 rounded-lg p-4">
                <p className="text-xs font-medium text-gray-500 uppercase mb-1">
                  Languages
                </p>
                <p className="text-sm text-gray-900">
                  {questionnaire.languages
                    ?.slice(0, 3)
                    .map(c => LANGUAGE_NAMES[c] || c)
                    .join(', ')}
                  {(questionnaire.languages?.length || 0) > 3 &&
                    ` +${(questionnaire.languages?.length || 0) - 3} more`}
                  {!questionnaire.languages?.length && 'English'}
                </p>
              </div>
              {/* Channels */}
              <div className="bg-gray-50 rounded-lg p-4">
                <p className="text-xs font-medium text-gray-500 uppercase mb-1">
                  Channels
                </p>
                <p className="text-sm text-gray-900">
                  {questionnaire.integrationChannels
                    ?.map(c => CHANNEL_LABELS[c] || c)
                    .join(', ') || 'None yet'}
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Stats */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            {
              name: 'Total Conversations',
              value: stats?.totalConversations || 0,
              icon: MessageSquare,
              color: 'bg-blue-500',
            },
            {
              name: 'Active Now',
              value: stats?.activeConversations || 0,
              icon: Users,
              color: 'bg-green-500',
            },
            {
              name: 'AI Handled',
              value: stats?.aiResolutionRate || 0,
              icon: Bot,
              color: 'bg-purple-500',
            },
            {
              name: 'Channels',
              value: telegramConnected ? 1 : 0,
              icon: Zap,
              color: 'bg-yellow-500',
            },
          ].map(card => {
            const Icon = card.icon
            return (
              <div key={card.name} className="bg-white rounded-lg shadow p-5">
                <div className="flex items-center">
                  <div className={`${card.color} rounded-lg p-3 mr-4`}>
                    <Icon className="h-5 w-5 text-white" />
                  </div>
                  <div>
                    <p className="text-xs font-medium text-gray-500">{card.name}</p>
                    <p className="text-2xl font-bold text-gray-900">{card.value}</p>
                  </div>
                </div>
              </div>
            )
          })}
        </div>

        {/* Quick Actions */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Link
            href="/test-ai"
            className="bg-white rounded-lg shadow p-5 hover:shadow-md transition-shadow"
          >
            <Bot className="h-7 w-7 text-blue-600 mb-3" />
            <h3 className="font-bold text-gray-900 text-sm mb-1">Test AI</h3>
            <p className="text-xs text-gray-500">Chat with your agent and tweak config</p>
          </Link>

          <Link
            href="/integrations"
            className="bg-white rounded-lg shadow p-5 hover:shadow-md transition-shadow"
          >
            <Send className="h-7 w-7 text-indigo-600 mb-3" />
            <h3 className="font-bold text-gray-900 text-sm mb-1">Integrations</h3>
            <p className="text-xs text-gray-500">Connect Telegram and more</p>
          </Link>

          <Link
            href="/knowledge-base"
            className="bg-white rounded-lg shadow p-5 hover:shadow-md transition-shadow"
          >
            <BookOpen className="h-7 w-7 text-purple-600 mb-3" />
            <h3 className="font-bold text-gray-900 text-sm mb-1">Knowledge Base</h3>
            <p className="text-xs text-gray-500">Train your AI with content</p>
          </Link>

          <Link
            href="/conversations"
            className="bg-white rounded-lg shadow p-5 hover:shadow-md transition-shadow"
          >
            <MessageSquare className="h-7 w-7 text-green-600 mb-3" />
            <h3 className="font-bold text-gray-900 text-sm mb-1">Conversations</h3>
            <p className="text-xs text-gray-500">View customer chats</p>
          </Link>
        </div>

        {/* Recent Conversations */}
        {recentConversations.length > 0 && (
          <div className="bg-white rounded-lg shadow">
            <div className="px-6 py-4 border-b flex items-center justify-between">
              <h2 className="text-lg font-bold text-gray-900">Recent Conversations</h2>
              <Link
                href="/conversations"
                className="text-sm text-blue-600 hover:text-blue-700 flex items-center gap-1"
              >
                View all <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
            <div className="divide-y">
              {recentConversations.map((conversation: any) => (
                <div key={conversation.id} className="px-6 py-4 hover:bg-gray-50">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-medium text-gray-900">
                        {conversation.customerName || 'Unknown'}
                      </p>
                      <p className="text-sm text-gray-600">{conversation.customerEmail}</p>
                    </div>
                    <span
                      className={`px-3 py-1 rounded-full text-xs font-medium ${
                        conversation.status === 'active'
                          ? 'bg-green-100 text-green-800'
                          : conversation.status === 'resolved'
                          ? 'bg-blue-100 text-blue-800'
                          : 'bg-yellow-100 text-yellow-800'
                      }`}
                    >
                      {conversation.status}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </Layout>
  )
}
