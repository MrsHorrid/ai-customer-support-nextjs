'use client'

import { useEffect, useState } from 'react'
import { Layout } from '@/components/Layout'
import { apiClient } from '@/lib/api'
import { BookOpen, Plus, Trash2, Edit2 } from 'lucide-react'
import toast from 'react-hot-toast'

interface KnowledgeItem {
  id: string
  title: string
  content: string
  type: string
  category?: string
  isActive: boolean
}

export default function KnowledgeBasePage() {
  const [items, setItems] = useState<KnowledgeItem[]>([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [formData, setFormData] = useState({
    title: '',
    content: '',
    type: 'doc',
    category: 'general',
  })
  const [editingId, setEditingId] = useState<string | null>(null)

  useEffect(() => {
    fetchItems()
  }, [])

  const fetchItems = async () => {
    try {
      setLoading(true)
      const data = await apiClient.get('/knowledge')
      setItems(data || [])
    } catch (error: any) {
      console.error('Error fetching knowledge items:', error)
      toast.error('Failed to load knowledge base')
    } finally {
      setLoading(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!formData.title.trim() || !formData.content.trim()) {
      toast.error('Title and content are required')
      return
    }

    try {
      if (editingId) {
        await apiClient.patch(`/knowledge/${editingId}`, formData)
        setItems(items.map((item) =>
          item.id === editingId ? { ...item, ...formData } : item
        ))
        toast.success('Knowledge item updated')
      } else {
        const newItem = await apiClient.post('/knowledge', formData)
        setItems([...items, newItem])
        toast.success('Knowledge item created')
      }

      setFormData({ title: '', content: '', type: 'doc', category: 'general' })
      setEditingId(null)
      setShowForm(false)
    } catch (error: any) {
      toast.error(error.message || 'Failed to save knowledge item')
    }
  }

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this item?')) return

    try {
      await apiClient.delete(`/knowledge/${id}`)
      setItems(items.filter((item) => item.id !== id))
      toast.success('Knowledge item deleted')
    } catch (error: any) {
      toast.error(error.message || 'Failed to delete knowledge item')
    }
  }

  const handleEdit = (item: KnowledgeItem) => {
    setFormData({
      title: item.title,
      content: item.content,
      type: item.type,
      category: item.category || 'general',
    })
    setEditingId(item.id)
    setShowForm(true)
  }

  return (
    <Layout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Knowledge Base</h1>
            <p className="mt-2 text-gray-600">Create and manage training data for the AI</p>
          </div>
          <button
            onClick={() => {
              setFormData({ title: '', content: '', type: 'doc', category: 'general' })
              setEditingId(null)
              setShowForm(!showForm)
            }}
            className="bg-blue-600 text-white rounded-lg px-4 py-2 hover:bg-blue-700 flex items-center gap-2"
          >
            <Plus className="h-4 w-4" />
            Add Item
          </button>
        </div>

        {/* Form */}
        {showForm && (
          <div className="bg-white rounded-lg shadow p-6">
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Title
                </label>
                <input
                  type="text"
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  placeholder="Knowledge item title"
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Content
                </label>
                <textarea
                  value={formData.content}
                  onChange={(e) => setFormData({ ...formData, content: e.target.value })}
                  placeholder="Knowledge item content"
                  rows={6}
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Type
                  </label>
                  <select
                    value={formData.type}
                    onChange={(e) => setFormData({ ...formData, type: e.target.value })}
                    className="w-full rounded-lg border border-gray-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="doc">Documentation</option>
                    <option value="faq">FAQ</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Category
                  </label>
                  <input
                    type="text"
                    value={formData.category}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                    placeholder="e.g., general, billing"
                    className="w-full rounded-lg border border-gray-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>

              <div className="flex gap-4">
                <button
                  type="submit"
                  className="bg-blue-600 text-white rounded-lg px-4 py-2 hover:bg-blue-700"
                >
                  {editingId ? 'Update' : 'Create'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowForm(false)
                    setEditingId(null)
                  }}
                  className="border border-gray-300 rounded-lg px-4 py-2 hover:bg-gray-50"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        )}

        {/* Knowledge Items */}
        <div className="bg-white rounded-lg shadow">
          {loading ? (
            <div className="p-8 text-center">
              <div className="inline-block">
                <div className="h-12 w-12 rounded-full border-4 border-blue-200 border-t-blue-600 animate-spin"></div>
              </div>
              <p className="mt-4 text-gray-600">Loading knowledge base...</p>
            </div>
          ) : items.length > 0 ? (
            <div className="divide-y">
              {items.map((item) => (
                <div key={item.id} className="p-6 hover:bg-gray-50">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <h3 className="font-bold text-gray-900">{item.title}</h3>
                      <p className="text-sm text-gray-600 mt-2 line-clamp-2">
                        {item.content}
                      </p>
                      <div className="flex gap-2 mt-3">
                        <span className="text-xs bg-gray-100 text-gray-700 px-2 py-1 rounded">
                          {item.type}
                        </span>
                        {item.category && (
                          <span className="text-xs bg-blue-100 text-blue-700 px-2 py-1 rounded">
                            {item.category}
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="flex gap-2 ml-4">
                      <button
                        onClick={() => handleEdit(item)}
                        className="p-2 hover:bg-blue-50 text-blue-600 rounded-lg transition-colors"
                      >
                        <Edit2 className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() => handleDelete(item.id)}
                        className="p-2 hover:bg-red-50 text-red-600 rounded-lg transition-colors"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="p-8 text-center text-gray-500">
              <BookOpen className="h-12 w-12 mx-auto text-gray-400 mb-4" />
              <p>No knowledge items yet</p>
              <p className="text-sm text-gray-400 mt-2">Create your first item to get started</p>
            </div>
          )}
        </div>
      </div>
    </Layout>
  )
}
