'use client'

import { Layout } from '@/components/Layout'
import { Settings as SettingsIcon } from 'lucide-react'

export default function SettingsPage() {
  return (
    <Layout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Settings</h1>
          <p className="mt-2 text-gray-600">Manage your account and organization settings</p>
        </div>

        <div className="bg-white rounded-lg shadow p-8 text-center">
          <SettingsIcon className="h-12 w-12 mx-auto text-gray-400 mb-4" />
          <p className="text-gray-600">Settings coming soon</p>
        </div>
      </div>
    </Layout>
  )
}
