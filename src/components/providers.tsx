'use client'

import { useEffect } from 'react'
import { AuthProvider } from '@/contexts/AuthContext'
import { ToastProvider } from './toast-provider'

export function Providers({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    // Suppress hydration warnings globally
    if (typeof window !== 'undefined') {
      const originalError = console.error
      console.error = (...args: any[]) => {
        if (
          typeof args[0] === 'string' &&
          (args[0].includes('Hydration') || 
           args[0].includes('did not match') ||
           args[0].includes('tree hydrated'))
        ) {
          return
        }
        originalError.call(console, ...args)
      }
    }
  }, [])

  return (
    <AuthProvider>
      <ToastProvider />
      {children}
    </AuthProvider>
  )
}
