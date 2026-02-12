'use client'

import { useState, useRef, useEffect, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import { useAuth } from '@/contexts/AuthContext'
import { Layout } from '@/components/Layout'
import {
  Send,
  Bot,
  User,
  Settings2,
  Trash2,
  Loader2,
  StopCircle,
} from 'lucide-react'
import toast from 'react-hot-toast'

interface Message {
  role: 'user' | 'assistant'
  content: string
}

const MODELS = [
  { id: 'meta/llama-3.1-8b-instruct', label: 'Llama 3.1 8B' },
  { id: 'meta/llama-3.1-70b-instruct', label: 'Llama 3.1 70B' },
  { id: 'meta/llama-3.1-405b-instruct', label: 'Llama 3.1 405B' },
  { id: 'moonshotai/kimi-k2.5', label: 'Kimi K2.5 (1T MoE)' },
  { id: 'z-ai/glm4.7', label: 'GLM-4.7 (358B)' },
  { id: 'mistralai/mistral-7b-instruct-v0.3', label: 'Mistral 7B' },
  { id: 'google/gemma-2-9b-it', label: 'Gemma 2 9B' },
  { id: 'deepseek-ai/deepseek-r1', label: 'DeepSeek R1' },
]

export default function TestAIPage() {
  const router = useRouter()
  const { user, loading: authLoading } = useAuth()
  const [messages, setMessages] = useState<Message[]>([])
  const [input, setInput] = useState('')
  const [sending, setSending] = useState(false)
  const [streaming, setStreaming] = useState(false)
  const [showConfig, setShowConfig] = useState(true)
  const [model, setModel] = useState('meta/llama-3.1-8b-instruct')
  const [temperature, setTemperature] = useState(0.7)
  const [lastConfig, setLastConfig] = useState<any>(null)
  const [elapsedMs, setElapsedMs] = useState(0)
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const abortRef = useRef<AbortController | null>(null)
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null)

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  useEffect(() => {
    if (!authLoading && !user) router.push('/login')
  }, [authLoading, user, router])

  // Clean up timer on unmount
  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current)
    }
  }, [])

  const stopStreaming = useCallback(() => {
    abortRef.current?.abort()
    abortRef.current = null
    setSending(false)
    setStreaming(false)
    if (timerRef.current) {
      clearInterval(timerRef.current)
      timerRef.current = null
    }
  }, [])

  const sendMessage = async () => {
    const text = input.trim()
    if (!text || sending) return

    const newMessages: Message[] = [...messages, { role: 'user', content: text }]
    setMessages(newMessages)
    setInput('')
    setSending(true)
    setStreaming(false)
    setElapsedMs(0)

    // Start a timer to show how long the request has been running
    const start = Date.now()
    timerRef.current = setInterval(() => {
      setElapsedMs(Date.now() - start)
    }, 100)

    const controller = new AbortController()
    abortRef.current = controller

    try {
      // Get auth token
      const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null

      const res = await fetch('/api/test-chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          messages: newMessages.map(m => ({ role: m.role, content: m.content })),
          overrideConfig: { model, temperature },
          stream: true,
        }),
        signal: controller.signal,
      })

      if (!res.ok) {
        const errData = await res.json().catch(() => ({ error: 'Request failed' }))
        throw new Error(errData.error || `Request failed (${res.status})`)
      }

      // Stream the response
      setStreaming(true)
      const reader = res.body?.getReader()
      if (!reader) throw new Error('No response stream')

      const decoder = new TextDecoder()
      let assistantContent = ''

      // Add a placeholder assistant message
      setMessages(prev => [...prev, { role: 'assistant', content: '' }])

      while (true) {
        const { done, value } = await reader.read()
        if (done) break

        const chunk = decoder.decode(value, { stream: true })
        assistantContent += chunk

        // Update the last (assistant) message progressively
        const updatedContent = assistantContent
        setMessages(prev => {
          const copy = [...prev]
          copy[copy.length - 1] = { role: 'assistant', content: updatedContent }
          return copy
        })
      }

      // If we got no content at all, show a fallback
      if (!assistantContent.trim()) {
        setMessages(prev => {
          const copy = [...prev]
          copy[copy.length - 1] = {
            role: 'assistant',
            content: 'The model returned an empty response. Try a different model or rephrase your question.',
          }
          return copy
        })
      }

      setLastConfig({ model, temperature })
    } catch (error: any) {
      if (error.name === 'AbortError') {
        // User cancelled — just mark the existing message
        setMessages(prev => {
          const copy = [...prev]
          const last = copy[copy.length - 1]
          if (last?.role === 'assistant' && !last.content) {
            copy[copy.length - 1] = { role: 'assistant', content: '[Cancelled]' }
          }
          return copy
        })
      } else {
        toast.error(error.message || 'AI request failed')
        // If there's already an empty assistant message, update it; otherwise add one
        setMessages(prev => {
          const copy = [...prev]
          const last = copy[copy.length - 1]
          if (last?.role === 'assistant' && !last.content) {
            copy[copy.length - 1] = {
              role: 'assistant',
              content: `Error: ${error.message || 'Something went wrong. Check your NVIDIA NIM API key and try again.'}`,
            }
          } else {
            copy.push({
              role: 'assistant',
              content: `Error: ${error.message || 'Something went wrong. Check your NVIDIA NIM API key and try again.'}`,
            })
          }
          return copy
        })
      }
    } finally {
      setSending(false)
      setStreaming(false)
      abortRef.current = null
      if (timerRef.current) {
        clearInterval(timerRef.current)
        timerRef.current = null
      }
    }
  }

  const formatElapsed = (ms: number) => {
    if (ms < 1000) return '0s'
    const s = Math.floor(ms / 1000)
    return `${s}s`
  }

  if (authLoading) {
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
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Test Your AI Agent</h1>
            <p className="mt-1 text-gray-600">
              Chat with your AI to test how it responds. Adjust the model and temperature in real-time.
            </p>
          </div>
          <button
            onClick={() => setShowConfig(!showConfig)}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg border text-sm font-medium transition-colors ${
              showConfig
                ? 'bg-blue-50 border-blue-300 text-blue-700'
                : 'border-gray-300 text-gray-700 hover:bg-gray-50'
            }`}
          >
            <Settings2 className="h-4 w-4" />
            Config
          </button>
        </div>

        <div className="flex gap-4" style={{ height: 'calc(100vh - 240px)' }}>
          {/* Chat Panel */}
          <div className="flex-1 bg-white rounded-lg shadow flex flex-col">
            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              {messages.length === 0 && (
                <div className="flex flex-col items-center justify-center h-full text-gray-400">
                  <Bot className="h-16 w-16 mb-4" />
                  <p className="text-lg font-medium">Send a message to test your AI</p>
                  <p className="text-sm mt-1">
                    The AI will use your questionnaire config and knowledge base
                  </p>
                </div>
              )}
              {messages.map((msg, i) => (
                <div
                  key={i}
                  className={`flex items-start gap-3 ${
                    msg.role === 'user' ? 'flex-row-reverse' : ''
                  }`}
                >
                  <div
                    className={`flex-shrink-0 h-8 w-8 rounded-full flex items-center justify-center ${
                      msg.role === 'user'
                        ? 'bg-blue-600 text-white'
                        : 'bg-gray-200 text-gray-600'
                    }`}
                  >
                    {msg.role === 'user' ? (
                      <User className="h-4 w-4" />
                    ) : (
                      <Bot className="h-4 w-4" />
                    )}
                  </div>
                  <div
                    className={`max-w-[75%] rounded-lg px-4 py-2 text-sm leading-relaxed ${
                      msg.role === 'user'
                        ? 'bg-blue-600 text-white'
                        : 'bg-gray-100 text-gray-900'
                    }`}
                  >
                    <p className="whitespace-pre-wrap">{msg.content}</p>
                    {/* Show cursor while streaming the last assistant message */}
                    {streaming && i === messages.length - 1 && msg.role === 'assistant' && (
                      <span className="inline-block w-2 h-4 bg-gray-600 animate-pulse ml-0.5 align-text-bottom" />
                    )}
                  </div>
                </div>
              ))}
              {/* Show waiting indicator before first token arrives */}
              {sending && !streaming && (
                <div className="flex items-start gap-3">
                  <div className="flex-shrink-0 h-8 w-8 rounded-full flex items-center justify-center bg-gray-200 text-gray-600">
                    <Bot className="h-4 w-4" />
                  </div>
                  <div className="bg-gray-100 rounded-lg px-4 py-3">
                    <div className="flex items-center gap-3">
                      <div className="flex gap-1">
                        <div className="h-2 w-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                        <div className="h-2 w-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                        <div className="h-2 w-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                      </div>
                      <span className="text-xs text-gray-500">
                        {elapsedMs > 15000
                          ? `Waiting for model... ${formatElapsed(elapsedMs)} (reasoning models can take 30-90s)`
                          : elapsedMs > 3000
                          ? `Model is thinking... ${formatElapsed(elapsedMs)}`
                          : `Sending... ${formatElapsed(elapsedMs)}`}
                      </span>
                    </div>
                  </div>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Input */}
            <div className="border-t p-4">
              <div className="flex gap-3">
                <input
                  type="text"
                  value={input}
                  onChange={e => setInput(e.target.value)}
                  onKeyDown={e => e.key === 'Enter' && !e.shiftKey && sendMessage()}
                  placeholder="Type a message to test your AI..."
                  className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"
                  disabled={sending}
                />
                {sending ? (
                  <button
                    onClick={stopStreaming}
                    className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
                    title="Stop generating"
                  >
                    <StopCircle className="h-4 w-4" />
                  </button>
                ) : (
                  <button
                    onClick={sendMessage}
                    disabled={!input.trim()}
                    className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                  >
                    <Send className="h-4 w-4" />
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Config Panel */}
          {showConfig && (
            <div className="w-80 bg-white rounded-lg shadow p-6 space-y-6 overflow-y-auto">
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-gray-900">Configuration</h3>
                <button
                  onClick={() => {
                    setMessages([])
                    setLastConfig(null)
                  }}
                  className="text-sm text-red-600 hover:text-red-700 flex items-center gap-1"
                >
                  <Trash2 className="h-3 w-3" />
                  Clear chat
                </button>
              </div>

              {/* Model */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Model
                </label>
                <select
                  value={model}
                  onChange={e => setModel(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500"
                >
                  {MODELS.map(m => (
                    <option key={m.id} value={m.id}>
                      {m.label}
                    </option>
                  ))}
                </select>
              </div>

              {/* Temperature */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Temperature: {temperature.toFixed(1)}
                </label>
                <input
                  type="range"
                  min="0"
                  max="2"
                  step="0.1"
                  value={temperature}
                  onChange={e => setTemperature(parseFloat(e.target.value))}
                  className="w-full"
                />
                <div className="flex justify-between text-xs text-gray-500 mt-1">
                  <span>Focused</span>
                  <span>Creative</span>
                </div>
              </div>

              {/* Status */}
              <div className="border-t pt-4">
                <h4 className="text-sm font-medium text-gray-700 mb-2">Status</h4>
                <div className="text-xs text-gray-600 space-y-1">
                  <p>
                    <span className="font-medium">Messages:</span> {messages.length}
                  </p>
                  {lastConfig && (
                    <>
                      <p>
                        <span className="font-medium">Last model:</span>{' '}
                        {MODELS.find(m => m.id === lastConfig.model)?.label || lastConfig.model}
                      </p>
                      <p>
                        <span className="font-medium">Last temp:</span>{' '}
                        {lastConfig.temperature}
                      </p>
                    </>
                  )}
                </div>
              </div>

              {/* Tips */}
              <div className="bg-blue-50 rounded-lg p-4">
                <h4 className="text-sm font-bold text-blue-900 mb-2">Tips</h4>
                <ul className="text-xs text-blue-800 space-y-1">
                  <li>- Responses stream in real-time now</li>
                  <li>- First request may take 30-60s (model cold start)</li>
                  <li>- Hit the stop button to cancel mid-stream</li>
                  <li>- Add knowledge base articles for better answers</li>
                  <li>- Lower temperature = more consistent</li>
                  <li>- Higher temperature = more creative</li>
                </ul>
              </div>
            </div>
          )}
        </div>
      </div>
    </Layout>
  )
}
