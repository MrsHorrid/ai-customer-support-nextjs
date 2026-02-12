'use client'

import { Layout } from '@/components/Layout'
import { Users, Plus } from 'lucide-react'

export default function TeamPage() {
  return (
    <Layout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Team Members</h1>
            <p className="mt-2 text-gray-600">Manage your team and permissions</p>
          </div>
          <button className="bg-blue-600 text-white rounded-lg px-4 py-2 hover:bg-blue-700 flex items-center gap-2">
            <Plus className="h-4 w-4" />
            Add Member
          </button>
        </div>

        <div className="bg-white rounded-lg shadow p-8 text-center">
          <Users className="h-12 w-12 mx-auto text-gray-400 mb-4" />
          <p className="text-gray-600">Team management coming soon</p>
        </div>
      </div>
    </Layout>
  )
}
