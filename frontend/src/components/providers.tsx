'use client'
import { useState, useEffect } from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { ToastProvider } from '@/components/Toast'
import { LanguageProvider } from '@/context/LanguageContext'
import PWAInstallPrompt from '@/components/PWAInstallPrompt'
import PushNotificationPrompt from '@/components/PushNotificationPrompt'
import { reportError } from '@/lib/report-error'

export function Providers({ children }: { children: React.ReactNode }) {
  const [queryClient] = useState(() => new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 60 * 1000,
        refetchOnWindowFocus: false,
      },
    },
  }))

  useEffect(() => {
    if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
      // The number gets a changed sw.js past Cloudflare's cache; raise it together with CACHE_NAME in sw.js.
      navigator.serviceWorker.register('/sw.js?v=5', { updateViaCache: 'none' }).then(function(reg) {
        console.log('SW registered:', reg.scope);
      }).catch(function(err) {
        console.error('SW registration failed:', err);
      });
    }
  }, [])

  useEffect(() => {
    const onError = (event: ErrorEvent) => reportError(event.error ?? event.message)
    const onRejection = (event: PromiseRejectionEvent) => reportError(event.reason)
    window.addEventListener('error', onError)
    window.addEventListener('unhandledrejection', onRejection)
    return () => {
      window.removeEventListener('error', onError)
      window.removeEventListener('unhandledrejection', onRejection)
    }
  }, [])

  return (
    <QueryClientProvider client={queryClient}>
      <LanguageProvider>
        <ToastProvider>
          {children}
          <PWAInstallPrompt />
          <PushNotificationPrompt />
        </ToastProvider>
      </LanguageProvider>
    </QueryClientProvider>
  )
}
