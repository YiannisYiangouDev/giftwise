'use client'
import { useState, useEffect } from 'react'
import { usePathname } from 'next/navigation'
import { Bell, X, Check, Sparkles } from 'lucide-react'
import { useToast } from '@/components/Toast'
import { useLanguage } from '@/context/LanguageContext'
import { enablePush, pushIsOn, pushSupported, pushTurnedOff, refreshPush } from '@/lib/push-client'
import { reportError } from '@/lib/report-error'

/** Sent by the bell in the top bar. */
export const ASK_PUSH_EVENT = 'giftwise:ask-push'

export default function PushNotificationPrompt() {
  const { t } = useLanguage()
  const { toast } = useToast()
  const [showPrompt, setShowPrompt] = useState(false)
  const [loading, setLoading] = useState(false)
  const [subscribedSuccess, setSubscribedSuccess] = useState(false)

  // Not on the login page or on shared lists: a device is registered to a member.
  const pathname = usePathname()
  const members = pathname !== '/login' && !pathname.startsWith('/s/')

  useEffect(() => {
    if (!members || !pushSupported()) return
    if (Notification.permission !== 'default') {
      refreshPush().catch(() => {})
      return
    }

    // "Maybe later" lasts for this visit; the next time GiftWise is opened it asks again.
    if (pushTurnedOff() || sessionStorage.getItem('giftwise_push_dismissed')) return

    const timer = setTimeout(() => setShowPrompt(true), 3500)
    return () => clearTimeout(timer)
  }, [members])

  useEffect(() => {
    if (!members) return
    const onAsk = () => {
      if (!pushSupported()) toast(t('push_unsupported'), 'error')
      else if (Notification.permission === 'denied') toast(t('push_denied'), 'error')
      else if (pushIsOn()) toast(t('push_on'), 'success')
      else setShowPrompt(true)
    }
    window.addEventListener(ASK_PUSH_EVENT, onAsk)
    return () => window.removeEventListener(ASK_PUSH_EVENT, onAsk)
  }, [members, t, toast])

  const handleSubscribe = async () => {
    setLoading(true)
    try {
      if (await enablePush() === 'on') {
        setSubscribedSuccess(true)
        setTimeout(() => setSubscribedSuccess(false), 4000)
      } else if (Notification.permission === 'denied') {
        toast(t('push_denied'), 'error')
      }
    } catch (err) {
      reportError(err)
      toast(t('push_failed'), 'error')
    } finally {
      setShowPrompt(false)
      setLoading(false)
    }
  }

  const handleDismiss = () => {
    setShowPrompt(false)
    sessionStorage.setItem('giftwise_push_dismissed', '1')
  }

  return (
    <>
      {/* Subscribed Success Toast */}
      {subscribedSuccess && (
        <div className="fixed safe-top right-4 z-50 flex items-center gap-3 px-4 py-3 rounded-2xl shadow-xl bg-gray-900/90 dark:bg-gray-900/90 border border-lux-gold/30 text-white backdrop-blur-md animate-in fade-in">
          <div className="w-8 h-8 rounded-xl bg-lux-gold/20 flex items-center justify-center text-lux-gold">
            <Check size={18} />
          </div>
          <div className="text-xs">
            <p className="font-semibold">{t('push_on')}</p>
            <p className="text-[11px] text-gray-300">{t('push_what')}</p>
          </div>
        </div>
      )}

      {/* Permission Banner Prompt */}
      {showPrompt && members && (
        <div className="fixed bottom-[calc(5rem+var(--sab))] md:bottom-6 left-4 right-4 md:left-auto md:right-6 md:max-w-md z-40 animate-in fade-in slide-in-from-bottom-4 duration-300">
          <div className="bg-white/95 dark:bg-gray-900/95 border border-brand-500/30 dark:border-brand-500/20 shadow-2xl rounded-2xl p-4 backdrop-blur-md relative overflow-hidden">
            <button
              onClick={handleDismiss}
              className="absolute top-3 right-3 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 p-1 rounded-lg transition"
              aria-label={t('push_ask_later')}
            >
              <X size={16} />
            </button>

            <div className="flex items-start gap-3.5">
              <div className="p-2 bg-brand-500/15 rounded-xl flex-shrink-0 text-brand-500 border border-brand-500/20">
                <Bell size={24} className="animate-pulse" />
              </div>

              <div className="flex-1 min-w-0 pr-4">
                <div className="flex items-center gap-1.5 mb-0.5">
                  <h4 className="text-sm font-semibold text-gray-900 dark:text-white">{t('push_ask_title')}</h4>
                  <Sparkles size={12} className="text-lux-gold" />
                </div>
                <p className="text-xs text-gray-500 dark:text-gray-400 leading-snug">
                  {t('push_what')}
                </p>

                <div className="mt-3 flex items-center gap-2">
                  <button
                    onClick={handleSubscribe}
                    disabled={loading}
                    className="btn-primary !py-1.5 !px-3.5 !text-xs shadow-md shadow-brand-500/20"
                  >
                    {t('push_ask_yes')}
                  </button>

                  <button
                    onClick={handleDismiss}
                    className="text-xs text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 font-medium px-2 py-1 transition"
                  >
                    {t('push_ask_later')}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
