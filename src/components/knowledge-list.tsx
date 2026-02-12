"use client"

import { useState } from "react"
import { KnowledgeItem } from "@prisma/client"
import Link from "next/link"
import { FileText, HelpCircle, Pencil, Trash2 } from "lucide-react"

interface KnowledgeListProps {
  items: KnowledgeItem[]
}

export function KnowledgeList({ items }: KnowledgeListProps) {
  const [deletingId, setDeletingId] = useState<string | null>(null)

  const handleDelete = async (id: string) => {
    if (!confirm("Are you sure you want to delete this item?")) return

    setDeletingId(id)
    try {
      const res = await fetch(`/api/knowledge/${id}`, {
        method: "DELETE",
      })

      if (res.ok) {
        window.location.reload()
      }
    } catch (error) {
      console.error("Failed to delete:", error)
    } finally {
      setDeletingId(null)
    }
  }

  if (items.length === 0) {
    return (
      <div className="bg-white rounded-lg border border-gray-200 p-8 text-center">
        <p className="text-gray-500 mb-4">No knowledge items yet.</p>
        <p className="text-sm text-gray-400">
          Add FAQs and documentation to help your AI assistant answer questions.
        </p>
      </div>
    )
  }

  return (
    <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
      <div className="divide-y divide-gray-200">
        {items.map((item) => (
          <div
            key={item.id}
            className="p-4 sm:px-6 hover:bg-gray-50"
          >
            <div className="flex items-start justify-between">
              <div className="flex-1 min-w-0">
                <div className="flex items-center space-x-2">
                  {item.type === "faq" ? (
                    <HelpCircle className="h-5 w-5 text-blue-500" />
                  ) : (
                    <FileText className="h-5 w-5 text-green-500" />
                  )}
                  <span
                    className={`text-xs font-medium px-2 py-0.5 rounded-full ${
                      item.type === "faq"
                        ? "bg-blue-100 text-blue-800"
                        : "bg-green-100 text-green-800"
                    }`}
                  >
                    {item.type.toUpperCase()}
                  </span>
                  {!item.isActive && (
                    <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-gray-100 text-gray-800">
                      Inactive
                    </span>
                  )}
                </div>
                <h3 className="mt-2 text-lg font-medium text-gray-900">
                  {item.title}
                </h3>
                <p className="mt-1 text-sm text-gray-600 line-clamp-2">
                  {item.content}
                </p>
              </div>
              <div className="ml-4 flex items-center space-x-2">
                <Link
                  href={`/knowledge-base/${item.id}/edit`}
                  className="p-2 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg"
                >
                  <Pencil className="h-4 w-4" />
                </Link>
                <button
                  onClick={() => handleDelete(item.id)}
                  disabled={deletingId === item.id}
                  className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg disabled:opacity-50"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}