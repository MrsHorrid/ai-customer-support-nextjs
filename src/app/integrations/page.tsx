'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { useAuth } from '@/contexts/AuthContext'
import { Layout } from '@/components/Layout'
import { apiClient } from '@/lib/api'
import {
  Send,
  CheckCircle,
  AlertCircle,
  Loader2,
  ExternalLink,
  Unplug,
} from 'lucide-react'
import toast from 'react-hot-toast'

export default function IntegrationsPage() {
  const router = useRouter()
  const { user, loading: authLoading } = useAuth()
  const [botToken, setBotToken] = useState('')
  const [connecting, setConnecting] = useState(false)
  const [disconnecting, setDisconnecting] = useState(false)
  const [telegramStatus, setTelegramStatus] = useState<{
    connected: boolean
    botUsername?: string
  }>({ connected: false })
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!authLoading && !user) {
      router.push('/login')
      return
    }
    if (!authLoading && user) loadStatus()
  }, [authLoading, user, router])

  const loadStatus = async () => {
    try {
      const data = await apiClient.get('/integrations/telegram')
      setTelegramStatus({
        connected: data.connected,
        botUsername: data.config?.botUsername,
      })
    } catch {
      // Not connected
    } finally {
      setLoading(false)
    }
  }

  const connectTelegram = async () => {
    if (!botToken.trim()) {
      toast.error('Please enter a bot token')
      return
    }

    setConnecting(true)
    try {
      const data = await apiClient.post('/integrations/telegram', { botToken })
      toast.success(data.message)
      setTelegramStatus({
        connected: true,
        botUsername: data.botUsername,
      })
      setBotToken('')
    } catch (error: any) {
      toast.error(error.message || 'Failed to connect')
    } finally {
      setConnecting(false)
    }
  }

  const disconnectTelegram = async () => {
    setDisconnecting(true)
    try {
      await apiClient.delete('/integrations/telegram')
      setTelegramStatus({ connected: false })
      toast.success('Telegram disconnected')
    } catch (error: any) {
      toast.error(error.message || 'Failed to disconnect')
    } finally {
      setDisconnecting(false)
    }
  }

  if (authLoading || loading) {
    return (
      <Layout>
        <div className="flex h-64 items-center justify-center">
          <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
        </div>
      </Layout>
    )
  }

  return (
    <Layout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Integrations</h1>
          <p className="mt-1 text-gray-600">
            Connect your AI agent to messaging platforms
          </p>
        </div>

        {/* Telegram */}
        <div className="bg-white rounded-lg shadow">
          <div className="p-6 border-b">
            <div className="flex items-center gap-4">
              <div className="h-12 w-12 bg-blue-500 rounded-lg flex items-center justify-center">
                <Send className="h-6 w-6 text-white" />
              </div>
              <div className="flex-1">
                <h2 className="text-lg font-bold text-gray-900">Telegram</h2>
                <p className="text-sm text-gray-600">
                  Connect a Telegram bot to let customers chat with your AI
                </p>
              </div>
              {telegramStatus.connected ? (
                <div className="flex items-center gap-2 text-green-600">
                  <CheckCircle className="h-5 w-5" />
                  <span className="text-sm font-medium">Connected</span>
                </div>
              ) : (
                <div className="flex items-center gap-2 text-gray-400">
                  <AlertCircle className="h-5 w-5" />
                  <span className="text-sm font-medium">Not connected</span>
                </div>
              )}
            </div>
          </div>

          <div className="p-6">
            {telegramStatus.connected ? (
              <div className="space-y-4">
                <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                  <div className="flex items-center gap-3">
                    <CheckCircle className="h-5 w-5 text-green-600" />
                    <div>
                      <p className="font-medium text-green-800">
                        Bot @{telegramStatus.botUsername} is live
                      </p>
                      <p className="text-sm text-green-700 mt-1">
                        Your AI agent is responding to messages on Telegram
                      </p>
                    </div>
                  </div>
                </div>

                <div className="flex gap-3">
                  <a
                    href={`https://t.me/${telegramStatus.botUsername}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 text-sm font-medium"
                  >
                    <ExternalLink className="h-4 w-4" />
                    Open in Telegram
                  </a>
                  <button
                    onClick={disconnectTelegram}
                    disabled={disconnecting}
                    className="flex items-center gap-2 px-4 py-2 border border-red-300 text-red-600 rounded-lg hover:bg-red-50 text-sm font-medium disabled:opacity-50"
                  >
                    {disconnecting ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Unplug className="h-4 w-4" />
                    )}
                    Disconnect
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="bg-gray-50 rounded-lg p-4">
                  <h3 className="text-sm font-bold text-gray-900 mb-2">
                    How to set up:
                  </h3>
                  <ol className="text-sm text-gray-600 space-y-2">
                    <li>
                      1. Open Telegram and search for{' '}
                      <a
                        href="https://t.me/BotFather"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-blue-600 hover:underline font-medium"
                      >
                        @BotFather
                      </a>
                    </li>
                    <li>2. Send <code className="bg-gray-200 px-1 rounded">/newbot</code> and follow the prompts</li>
                    <li>3. Copy the bot token BotFather gives you</li>
                    <li>4. Paste it below and click Connect</li>
                  </ol>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Bot Token
                  </label>
                  <input
                    type="text"
                    value={botToken}
                    onChange={e => setBotToken(e.target.value)}
                    placeholder="123456:ABC-DEF1234ghIkl-zyx57W2v1u123ew11"
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm font-mono"
                  />
                </div>

                <button
                  onClick={connectTelegram}
                  disabled={connecting || !botToken.trim()}
                  className="flex items-center gap-2 px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 text-sm font-medium"
                >
                  {connecting ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Send className="h-4 w-4" />
                  )}
                  {connecting ? 'Connecting...' : 'Connect Telegram Bot'}
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Coming Soon */}
        {['Discord', 'WhatsApp', 'Slack', 'Email'].map(channel => (
          <div
            key={channel}
            className="bg-white rounded-lg shadow p-6 opacity-60"
          >
            <div className="flex items-center gap-4">
              <div className="h-12 w-12 bg-gray-300 rounded-lg flex items-center justify-center">
                <Loader2 className="h-6 w-6 text-white" />
              </div>
              <div>
                <h2 className="text-lg font-bold text-gray-900">{channel}</h2>
                <p className="text-sm text-gray-500">Coming soon</p>
              </div>
            </div>
          </div>
        ))}
      </div>
    </Layout>
  )
}
