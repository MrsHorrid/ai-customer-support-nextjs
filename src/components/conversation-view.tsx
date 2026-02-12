"use client"

import { useState } from "react"
import { Conversation, Message } from "@prisma/client"
import { Send, Bot, User, Headphones } from "lucide-react"

interface ConversationViewProps {
  conversation: Conversation & {
    messages: Message[]
  }
}

export function ConversationView({ conversation }: ConversationViewProps) {
  const [messages, setMessages] = useState(conversation.messages)
  const [newMessage, setNewMessage] = useState("")
  const [status, setStatus] = useState(conversation.status)
  const [sending, setSending] = useState(false)

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newMessage.trim() || sending) return

    setSending(true)

    try {
      const res = await fetch(`/api/conversations/${conversation.id}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: newMessage, role: "agent" }),
      })

      if (res.ok) {
        const message = await res.json()
        setMessages((prev) => [...prev, message])
        setNewMessage("")
      }
    } catch (error) {
      console.error("Failed to send message:", error)
    } finally {
      setSending(false)
    }
  }

  const handleStatusChange = async (newStatus: string) => {
    try {
      const res = await fetch(`/api/conversations/${conversation.id}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus }),
      })

      if (res.ok) {
        setStatus(newStatus)
      }
    } catch (error) {
      console.error("Failed to update status:", error)
    }
  }

  return (
    <div className="bg-white rounded-lg border border-gray-200 flex flex-col h-[calc(100vh-250px)]">
      {/* Header */}
      <div className="p-4 border-b border-gray-200 flex justify-between items-center">
        <div className="flex items-center space-x-2">
          <span
            className={`px-2.5 py-0.5 rounded-full text-xs font-medium ${
              status === "active"
                ? "bg-green-100 text-green-800"
                : status === "resolved"
                ? "bg-blue-100 text-blue-800"
                : "bg-gray-100 text-gray-800"
            }`}
          >
            {status}
          </span>
        </div>
        <div className="flex space-x-2">
          {status !== "resolved" && (
            <button
              onClick={() => handleStatusChange("resolved")}
              className="px-3 py-1 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700"
            >
              Mark Resolved
            </button>
          )}
          {status !== "closed" && (
            <button
              onClick={() => handleStatusChange("closed")}
              className="px-3 py-1 text-sm bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200"
            >
              Close
            </button>
          )}
          {(status === "resolved" || status === "closed") && (
            <button
              onClick={() => handleStatusChange("active")}
              className="px-3 py-1 text-sm bg-green-600 text-white rounded-lg hover:bg-green-700"
            >
              Reopen
            </button>
          )}
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.length === 0 ? (
          <div className="text-center text-gray-500 py-8">No messages yet.</div>
        ) : (
          messages.map((message) => (
            <MessageBubble key={message.id} message={message} />
          ))
        )}
      </div>

      {/* Input */}
      <form onSubmit={handleSendMessage} className="p-4 border-t border-gray-200">
        <div className="flex space-x-2">
          <input
            type="text"
            value={newMessage}
            onChange={(e) => setNewMessage(e.target.value)}
            placeholder="Type your message..."
            className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            disabled={sending}
          />
          <button
            type="submit"
            disabled={sending || !newMessage.trim()}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Send className="h-5 w-5" />
          </button>
        </div>
      </form>
    </div>
  )
}

function MessageBubble({ message }: { message: Message }) {
  const isAgent = message.role === "agent"
  const isAssistant = message.role === "assistant"
  const isUser = message.role === "user"

  return (
    <div
      className={`flex ${
        isUser ? "justify-start" : "justify-end"
      }`}
    >
      <div
        className={`flex max-w-[70%] ${
          isUser ? "flex-row" : "flex-row-reverse"
        }`}
      >
        <div
          className={`flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center ${
            isAgent
              ? "bg-purple-100 text-purple-600"
              : isAssistant
              ? "bg-blue-100 text-blue-600"
              : "bg-gray-100 text-gray-600"
          }`}
        >
          {isAgent ? (
            <Headphones className="h-4 w-4" />
          ) : isAssistant ? (
            <Bot className="h-4 w-4" />
          ) : (
            <User className="h-4 w-4" />
          )}
        </div>
        <div
          className={`mx-2 px-4 py-2 rounded-lg ${
            isUser
              ? "bg-gray-100 text-gray-900"
              : isAgent
              ? "bg-purple-100 text-purple-900"
              : "bg-blue-100 text-blue-900"
          }`}
        >
          <p className="text-sm">{message.content}</p>
          <p className="text-xs mt-1 opacity-70">
            {new Date(message.createdAt).toLocaleTimeString()}
          </p>
        </div>
      </div>
    </div>
  )
}