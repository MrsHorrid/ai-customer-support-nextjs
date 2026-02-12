"use client"

import { useState } from "react"
import { Save, Loader2 } from "lucide-react"

interface SettingsData {
  widgetConfig?: string | null
  aiConfig?: string | null
  plan: string
}

interface SettingsFormProps {
  business: SettingsData
}

export function SettingsForm({ business }: SettingsFormProps) {
  const widgetConfig = business.widgetConfig ? JSON.parse(business.widgetConfig) : {}
  const aiConfig = business.aiConfig ? JSON.parse(business.aiConfig) : {}

  const [widget, setWidget] = useState({
    primaryColor: widgetConfig.primaryColor || "#2563eb",
    greeting: widgetConfig.greeting || "Hi there! How can we help you today?",
    agentName: widgetConfig.agentName || "AI Assistant",
    position: widgetConfig.position || "bottom-right",
  })

  const [ai, setAi] = useState({
    model: aiConfig.model || "meta/llama-3.1-8b-instruct",
    temperature: aiConfig.temperature || 0.7,
    systemPrompt:
      aiConfig.systemPrompt ||
      "You are a helpful customer support assistant. Answer questions based on the provided knowledge base. Be concise and friendly.",
  })

  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState("")

  const handleSave = async (section: string) => {
    setSaving(true)
    setMessage("")

    try {
      const data = section === "widget" ? widget : ai
      const res = await fetch(`/api/settings/${section}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      })

      if (res.ok) {
        setMessage("Settings saved successfully!")
      } else {
        setMessage("Failed to save settings")
      }
    } catch {
      setMessage("Something went wrong")
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="space-y-8">
      {message && (
        <div className="bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded">
          {message}
        </div>
      )}

      {/* Widget Settings */}
      <div className="bg-white rounded-lg border border-gray-200 p-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">Widget Settings</h2>
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700">
              Primary Color
            </label>
            <div className="mt-1 flex items-center space-x-2">
              <input
                type="color"
                value={widget.primaryColor}
                onChange={(e) =>
                  setWidget((prev) => ({ ...prev, primaryColor: e.target.value }))
                }
                className="h-10 w-20"
              />
              <input
                type="text"
                value={widget.primaryColor}
                onChange={(e) =>
                  setWidget((prev) => ({ ...prev, primaryColor: e.target.value }))
                }
                className="px-3 py-2 border border-gray-300 rounded-lg"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700">
              Agent Name
            </label>
            <input
              type="text"
              value={widget.agentName}
              onChange={(e) =>
                setWidget((prev) => ({ ...prev, agentName: e.target.value }))
              }
              className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-lg"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700">
              Greeting Message
            </label>
            <textarea
              value={widget.greeting}
              onChange={(e) =>
                setWidget((prev) => ({ ...prev, greeting: e.target.value }))
              }
              rows={2}
              className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-lg"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700">
              Position
            </label>
            <select
              value={widget.position}
              onChange={(e) =>
                setWidget((prev) => ({ ...prev, position: e.target.value }))
              }
              className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-lg"
            >
              <option value="bottom-right">Bottom Right</option>
              <option value="bottom-left">Bottom Left</option>
            </select>
          </div>

          <button
            onClick={() => handleSave("widget")}
            disabled={saving}
            className="flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
          >
            {saving ? (
              <Loader2 className="h-5 w-5 animate-spin" />
            ) : (
              <>
                <Save className="h-5 w-5 mr-2" />
                Save Widget Settings
              </>
            )}
          </button>
        </div>
      </div>

      {/* AI Settings */}
      <div className="bg-white rounded-lg border border-gray-200 p-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">AI Settings</h2>
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700">
              AI Model
            </label>
            <select
              value={ai.model}
              onChange={(e) => setAi((prev) => ({ ...prev, model: e.target.value }))}
              className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-lg"
            >
              <option value="meta/llama-3.1-8b-instruct">Llama 3.1 8B Instruct</option>
              <option value="meta/llama-3.1-70b-instruct">Llama 3.1 70B Instruct</option>
              <option value="meta/llama-3.1-405b-instruct">Llama 3.1 405B Instruct</option>
              <option value="moonshotai/kimi-k2.5">Kimi K2.5 (1T MoE)</option>
              <option value="z-ai/glm4.7">GLM-4.7 (358B)</option>
              <option value="mistralai/mistral-7b-instruct-v0.3">Mistral 7B Instruct</option>
              <option value="google/gemma-2-9b-it">Gemma 2 9B</option>
              <option value="deepseek-ai/deepseek-r1">DeepSeek R1</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700">
              Temperature: {ai.temperature}
            </label>
            <input
              type="range"
              min="0"
              max="2"
              step="0.1"
              value={ai.temperature}
              onChange={(e) =>
                setAi((prev) => ({ ...prev, temperature: parseFloat(e.target.value) }))
              }
              className="mt-1 block w-full"
            />
            <p className="text-sm text-gray-500">
              Lower values make responses more focused, higher values more creative.
            </p>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700">
              System Prompt
            </label>
            <textarea
              value={ai.systemPrompt}
              onChange={(e) => setAi((prev) => ({ ...prev, systemPrompt: e.target.value }))
              }
              rows={4}
              className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-lg"
            />
          </div>

          <button
            onClick={() => handleSave("ai")}
            disabled={saving}
            className="flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
          >
            {saving ? (
              <Loader2 className="h-5 w-5 animate-spin" />
            ) : (
              <>
                <Save className="h-5 w-5 mr-2" />
                Save AI Settings
              </>
            )}
          </button>
        </div>
      </div>

      {/* Billing */}
      <div className="bg-white rounded-lg border border-gray-200 p-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">Billing</h2>
        <div className="flex items-center justify-between">
          <div>
            <p className="font-medium text-gray-900">Current Plan</p>
            <p className="text-2xl font-bold text-blue-600">
              {business.plan.charAt(0).toUpperCase() + business.plan.slice(1)}
            </p>
          </div>
          <button className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50">
            Upgrade Plan
          </button>
        </div>
      </div>
    </div>
  )
}