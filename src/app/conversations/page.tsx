'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { Layout } from '@/components/Layout'
import { apiClient } from '@/lib/api'
import { MessageSquare, Filter } from 'lucide-react'
import toast from 'react-hot-toast'

interface Conversation {
  id: string
  customerName?: string
  customerEmail?: string
  status: string
  lastMessageAt?: string
  subject?: string
  assignedTo?: {
    firstName?: string
    lastName?: string
  }
}

export default function ConversationsPage() {
  const [conversations, setConversations] = useState<Conversation[]>([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState('all')
  const [page, setPage] = useState(1)
  const [total, setTotal] = useState(0)

  useEffect(() => {
    fetchConversations()
  }, [filter, page])

  const fetchConversations = async () => {
    try {
      setLoading(true)
      const params = new URLSearchParams({
        page: page.toString(),
        limit: '20',
      })

      if (filter !== 'all') {
        params.append('status', filter)
      }

      const data = await apiClient.get(`/conversations?${params}`)
      setConversations(data.conversations || [])
      setTotal(data.pagination?.total || 0)
    } catch (error: any) {
      console.error('Error fetching conversations:', error)
      toast.error('Failed to load conversations')
    } finally {
      setLoading(false)
    }
  }

  const statusColors: Record<string, string> = {
    active: 'bg-green-100 text-green-800',
    resolved: 'bg-blue-100 text-blue-800',
    'on-hold': 'bg-yellow-100 text-yellow-800',
    spam: 'bg-red-100 text-red-800',
  }

  return (
    <Layout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Conversations</h1>
            <p className="mt-2 text-gray-600">Manage customer support conversations</p>
          </div>
        </div>

        {/* Filter Bar */}
        <div className="bg-white rounded-lg shadow p-4 flex items-center gap-4">
          <Filter className="h-5 w-5 text-gray-600" />
          <div className="flex gap-2">
            {['all', 'active', 'resolved', 'on-hold', 'spam'].map((status) => (
              <button
                key={status}
                onClick={() => {
                  setFilter(status)
                  setPage(1)
                }}
                className={`px-4 py-2 rounded-lg text-sm font-medium capitalize transition-colors ${
                  filter === status
                    ? 'bg-blue-600 text-white'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                {status}
              </button>
            ))}
          </div>
        </div>

        {/* Conversations List */}
        <div className="bg-white rounded-lg shadow">
          {loading ? (
            <div className="p-8 text-center">
              <div className="inline-block">
                <div className="h-12 w-12 rounded-full border-4 border-blue-200 border-t-blue-600 animate-spin"></div>
              </div>
              <p className="mt-4 text-gray-600">Loading conversations...</p>
            </div>
          ) : conversations.length > 0 ? (
            <>
              <div className="divide-y">
                {conversations.map((conversation) => (
                  <Link
                    key={conversation.id}
                    href={`/conversations/${conversation.id}`}
                    className="block px-6 py-4 hover:bg-gray-50 transition-colors"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex-1">
                        <h3 className="font-medium text-gray-900">
                          {conversation.customerName || 'Unknown'}
                        </h3>
                        <p className="text-sm text-gray-600 mt-1">
                          {conversation.customerEmail}
                        </p>
                        {conversation.subject && (
                          <p className="text-sm text-gray-500 mt-1">
                            Subject: {conversation.subject}
                          </p>
                        )}
                      </div>
                      <div className="flex items-center gap-4">
                        {conversation.assignedTo && (
                          <div className="text-right">
                            <p className="text-sm text-gray-600">
                              {conversation.assignedTo.firstName}{' '}
                              {conversation.assignedTo.lastName}
                            </p>
                          </div>
                        )}
                        <span
                          className={`px-3 py-1 rounded-full text-xs font-medium capitalize ${
                            statusColors[conversation.status] || 'bg-gray-100 text-gray-800'
                          }`}
                        >
                          {conversation.status}
                        </span>
                      </div>
                    </div>
                  </Link>
                ))}
              </div>

              {/* Pagination */}
              <div className="px-6 py-4 border-t flex items-center justify-between">
                <p className="text-sm text-gray-600">
                  Showing {conversations.length} of {total}
                </p>
                <div className="flex gap-2">
                  <button
                    onClick={() => setPage(Math.max(1, page - 1))}
                    disabled={page === 1}
                    className="px-4 py-2 border rounded-lg disabled:opacity-50"
                  >
                    Previous
                  </button>
                  <button
                    onClick={() => setPage(page + 1)}
                    disabled={page * 20 >= total}
                    className="px-4 py-2 border rounded-lg disabled:opacity-50"
                  >
                    Next
                  </button>
                </div>
              </div>
            </>
          ) : (
            <div className="p-8 text-center text-gray-500">
              <MessageSquare className="h-12 w-12 mx-auto text-gray-400 mb-4" />
              <p>No conversations found</p>
            </div>
          )}
        </div>
      </div>
    </Layout>
  )
}
