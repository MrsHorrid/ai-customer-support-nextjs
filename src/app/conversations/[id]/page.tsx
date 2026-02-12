'use client'

import { useEffect, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { Layout } from '@/components/Layout'
import { apiClient } from '@/lib/api'
import { ArrowLeft, Send } from 'lucide-react'
import toast from 'react-hot-toast'

interface Message {
  id: string
  content: string
  role: string
  sender?: {
    type: string
    name?: string
  }
  createdAt: string
}

interface Conversation {
  id: string
  customerName?: string
  customerEmail?: string
  status: string
  messages: Message[]
}

export default function ConversationDetailPage() {
  const params = useParams()
  const router = useRouter()
  const conversationId = params.id as string

  const [conversation, setConversation] = useState<Conversation | null>(null)
  const [loading, setLoading] = useState(true)
  const [message, setMessage] = useState('')
  const [sending, setSending] = useState(false)

  useEffect(() => {
    fetchConversation()
  }, [conversationId])

  const fetchConversation = async () => {
    try {
      setLoading(true)
      const data = await apiClient.get(`/conversations/${conversationId}`)
      setConversation(data)
    } catch (error: any) {
      console.error('Error fetching conversation:', error)
      toast.error('Failed to load conversation')
      router.push('/conversations')
    } finally {
      setLoading(false)
    }
  }

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!message.trim()) return

    try {
      setSending(true)
      const newMessage = await apiClient.post(
        `/conversations/${conversationId}/messages`,
        { content: message }
      )

      setConversation((prev) => {
        if (!prev) return prev
        return {
          ...prev,
          messages: [...(prev.messages || []), newMessage],
        }
      })

      setMessage('')
      toast.success('Message sent')
    } catch (error: any) {
      console.error('Error sending message:', error)
      toast.error(error.message || 'Failed to send message')
    } finally {
      setSending(false)
    }
  }

  if (loading) {
    return (
      <Layout>
        <div className="flex h-96 items-center justify-center">
          <div className="text-center">
            <div className="h-12 w-12 rounded-full border-4 border-blue-200 border-t-blue-600 animate-spin mx-auto"></div>
            <p className="mt-4 text-gray-600">Loading conversation...</p>
          </div>
        </div>
      </Layout>
    )
  }

  if (!conversation) {
    return (
      <Layout>
        <div className="text-center py-12">
          <p className="text-gray-600">Conversation not found</p>
        </div>
      </Layout>
    )
  }

  return (
    <Layout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center gap-4">
          <button
            onClick={() => router.back()}
            className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
          >
            <ArrowLeft className="h-5 w-5" />
          </button>
          <div className="flex-1">
            <h1 className="text-2xl font-bold text-gray-900">
              {conversation.customerName || 'Unknown'}
            </h1>
            <p className="text-gray-600">{conversation.customerEmail}</p>
          </div>
          <span className={`px-4 py-2 rounded-full font-medium capitalize ${
            conversation.status === 'active'
              ? 'bg-green-100 text-green-800'
              : conversation.status === 'resolved'
              ? 'bg-blue-100 text-blue-800'
              : 'bg-yellow-100 text-yellow-800'
          }`}>
            {conversation.status}
          </span>
        </div>

        {/* Messages */}
        <div className="bg-white rounded-lg shadow flex flex-col h-96">
          <div className="flex-1 overflow-y-auto p-6 space-y-4">
            {conversation.messages && conversation.messages.length > 0 ? (
              conversation.messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex ${
                    msg.role === 'agent' ? 'justify-end' : 'justify-start'
                  }`}
                >
                  <div
                    className={`max-w-xs px-4 py-3 rounded-lg ${
                      msg.role === 'agent'
                        ? 'bg-blue-600 text-white'
                        : 'bg-gray-100 text-gray-900'
                    }`}
                  >
                    <p className="text-sm">{msg.content}</p>
                    <p
                      className={`text-xs mt-2 ${
                        msg.role === 'agent'
                          ? 'text-blue-100'
                          : 'text-gray-500'
                      }`}
                    >
                      {new Date(msg.createdAt).toLocaleTimeString()}
                    </p>
                  </div>
                </div>
              ))
            ) : (
              <div className="flex items-center justify-center h-full text-gray-500">
                <p>No messages yet</p>
              </div>
            )}
          </div>

          {/* Message Input */}
          <div className="border-t p-4">
            <form onSubmit={handleSendMessage} className="flex gap-4">
              <input
                type="text"
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Type your message..."
                className="flex-1 rounded-lg border border-gray-300 px-4 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                disabled={sending}
              />
              <button
                type="submit"
                disabled={sending || !message.trim()}
                className="bg-blue-600 text-white rounded-lg px-4 py-2 hover:bg-blue-700 disabled:opacity-50 flex items-center gap-2"
              >
                <Send className="h-4 w-4" />
                {sending ? 'Sending...' : 'Send'}
              </button>
            </form>
          </div>
        </div>
      </div>
    </Layout>
  )
}
