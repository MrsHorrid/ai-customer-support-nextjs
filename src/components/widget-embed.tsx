"use client"

import { useState } from "react"
import { Copy, Check, Play } from "lucide-react"

interface BusinessData {
  widgetConfig?: string | null
  widgetToken: string
}

interface WidgetEmbedProps {
  business: BusinessData
}

export function WidgetEmbed({ business }: WidgetEmbedProps) {
  const [copied, setCopied] = useState(false)
  const [showPreview, setShowPreview] = useState(false)

  const widgetConfig = business.widgetConfig ? JSON.parse(business.widgetConfig) : {}
  const embedCode = `<!-- AI Customer Support Widget -->
<script src="${process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"}/widget.js" data-token="${business.widgetToken}"></script>
<!-- End AI Customer Support Widget -->`

  const handleCopy = () => {
    navigator.clipboard.writeText(embedCode)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <div className="space-y-6">
      {/* Embed Code */}
      <div className="bg-white rounded-lg border border-gray-200 p-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">Embed Code</h2>
        <p className="text-gray-600 mb-4">
          Copy and paste this code into your website&apos;s HTML, just before the
          closing <code>&lt;/body&gt;</code> tag.
        </p>

        <div className="relative">
          <pre className="bg-gray-900 text-gray-100 p-4 rounded-lg overflow-x-auto">
            <code>{embedCode}</code>
          </pre>
          <button
            onClick={handleCopy}
            className="absolute top-2 right-2 p-2 bg-gray-800 text-white rounded hover:bg-gray-700"
          >
            {copied ? (
              <Check className="h-5 w-5 text-green-400" />
            ) : (
              <Copy className="h-5 w-5" />
            )}
          </button>
        </div>

        <div className="mt-4 flex space-x-4">
          <button
            onClick={() => setShowPreview(!showPreview)}
            className="flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
          >
            <Play className="h-5 w-5 mr-2" />
            {showPreview ? "Hide Preview" : "Test Preview"}
          </button>
        </div>
      </div>

      {/* Widget Preview */}
      {showPreview && (
        <div className="bg-white rounded-lg border border-gray-200 p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Preview</h2>
          <div className="relative h-96 bg-gray-100 rounded-lg overflow-hidden">
            <div className="absolute inset-0 flex items-center justify-center">
              <p className="text-gray-400">Your website content would appear here</p>
            </div>

            {/* Widget Button */}
            <div
              className={`absolute ${
                widgetConfig.position === "bottom-left"
                  ? "left-4"
                  : "right-4"
              } bottom-4`}
            >
              <button
                className="w-14 h-14 rounded-full shadow-lg flex items-center justify-center text-white"
                style={{ backgroundColor: widgetConfig.primaryColor || "#2563eb" }}
              >
                <svg
                  className="w-6 h-6"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"
                  />
                </svg>
              </button>
            </div>

            {/* Widget Window */}
            <div
              className={`absolute ${
                widgetConfig.position === "bottom-left"
                  ? "left-4"
                  : "right-4"
              } bottom-20 w-80 bg-white rounded-lg shadow-2xl overflow-hidden`}
            >
              <div
                className="p-4 text-white"
                style={{ backgroundColor: widgetConfig.primaryColor || "#2563eb" }}
              >
                <h3 className="font-semibold">
                  {widgetConfig.agentName || "AI Assistant"}
                </h3>
                <p className="text-sm opacity-90">We typically reply in a few minutes</p>
              </div>
              <div className="h-48 p-4 overflow-y-auto">
                <div className="flex items-start space-x-2">
                  <div
                    className="w-8 h-8 rounded-full flex items-center justify-center text-white text-xs"
                    style={{
                      backgroundColor: widgetConfig.primaryColor || "#2563eb",
                    }}
                  >
                    AI
                  </div>
                  <div className="bg-gray-100 rounded-lg p-3 max-w-[70%]">
                    <p className="text-sm">
                      {widgetConfig.greeting ||
                        "Hi there! How can we help you today?"}
                    </p>
                  </div>
                </div>
              </div>
              <div className="p-3 border-t border-gray-200">
                <div className="flex space-x-2">
                  <input
                    type="text"
                    placeholder="Type your message..."
                    className="flex-1 px-3 py-2 border border-gray-300 rounded-lg text-sm"
                    disabled
                  />
                  <button
                    className="px-3 py-2 text-white rounded-lg text-sm"
                    style={{
                      backgroundColor: widgetConfig.primaryColor || "#2563eb",
                    }}
                  >
                    Send
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Widget Token */}
      <div className="bg-white rounded-lg border border-gray-200 p-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">Widget Token</h2>
        <p className="text-gray-600 mb-2">
          Your unique widget token for API access:
        </p>
        <code className="block bg-gray-100 p-3 rounded-lg text-sm font-mono break-all">
          {business.widgetToken}
        </code>
      </div>
    </div>
  )
}