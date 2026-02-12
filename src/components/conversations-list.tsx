"use client"

import Link from "next/link"
import { Conversation, Message } from "@prisma/client"

interface ConversationsListProps {
  conversations: (Conversation & {
    messages: Message[]
  })[]
}

export function ConversationsList({ conversations }: ConversationsListProps) {
  if (conversations.length === 0) {
    return (
      <div className="bg-white rounded-lg border border-gray-200 p-8 text-center">
        <p className="text-gray-500">No conversations found.</p>
      </div>
    )
  }

  return (
    <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
      <div className="divide-y divide-gray-200">
        {conversations.map((conversation) => (
          <Link
            key={conversation.id}
            href={`/conversations/${conversation.id}`}
            className="block hover:bg-gray-50 transition-colors"
          >
            <div className="p-4 sm:px-6">
              <div className="flex items-center justify-between">
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-gray-900 truncate">
                    {conversation.customerName || "Anonymous Customer"}
                  </p>
                  <p className="text-sm text-gray-500">
                    {conversation.customerEmail || "No email provided"}
                  </p>
                  {conversation.messages[0] && (
                    <p className="mt-1 text-sm text-gray-600 truncate max-w-2xl">
                      <span className="font-medium">
                        {conversation.messages[0].role === "assistant"
                          ? "AI: "
                          : conversation.messages[0].role === "agent"
                          ? "Agent: "
                          : "Customer: "}
                      </span>
                      {conversation.messages[0].content}
                    </p>
                  )}
                </div>
                <div className="ml-4 flex items-center space-x-4">
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-xs font-medium ${
                      conversation.status === "active"
                        ? "bg-green-100 text-green-800"
                        : conversation.status === "resolved"
                        ? "bg-blue-100 text-blue-800"
                        : "bg-gray-100 text-gray-800"
                    }`}
                  >
                    {conversation.status}
                  </span>
                  <span className="text-sm text-gray-500">
                    {new Date(conversation.updatedAt).toLocaleDateString()}
                  </span>
                </div>
              </div>
            </div>
          </Link>
        ))}
      </div>
    </div>
  )
}