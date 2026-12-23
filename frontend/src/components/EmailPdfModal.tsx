'use client'

import { useState } from 'react'
import ModalPortal from '@/components/ModalPortal'
import { X, Loader2, Mail } from 'lucide-react'
import { useToast } from '@/components/Toast'

interface EmailPdfModalProps {
  isOpen: boolean
  onClose: () => void
  wishlistId: string
}

export default function EmailPdfModal({ isOpen, onClose, wishlistId }: EmailPdfModalProps) {
  const [email, setEmail] = useState('')
  const [loading, setLoading] = useState(false)
  const { toast } = useToast()

  if (!isOpen) return null

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!email) return

    setLoading(true)
    try {
      const res = await fetch('/api/wishlists/email-pdf', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ wishlistId, email }),
      })

      const data = await res.json()

      if (!res.ok) {
        throw new Error(data.error || 'Failed to email PDF')
      }

      toast('Wishlist PDF sent successfully!', 'success')
      onClose()
      setEmail('')
    } catch (err: any) {
      toast(err.message || 'Something went wrong', 'error')
    } finally {
      setLoading(false)
    }
  }

  return (
    <ModalPortal>
      <div className="fixed inset-0 z-50 flex items-center justify-center safe-modal bg-black/60 backdrop-blur-sm animate-fade-in">
        <div className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-2xl w-full max-w-md p-6 shadow-2xl relative animate-scale-in">
          <button
            onClick={onClose}
            className="absolute top-4 right-4 p-1.5 rounded-full hover:bg-gray-100 dark:hover:bg-gray-800 text-gray-400 hover:text-gray-600 transition"
          >
            <X size={16} />
          </button>

          <div className="flex items-center gap-3.5 mb-6">
            <div className="w-10 h-10 rounded-xl bg-brand-500/10 dark:bg-brand-500/5 text-brand-500 flex items-center justify-center">
              <Mail size={20} />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Email Wishlist PDF</h2>
              <p className="text-xs text-gray-400 dark:text-gray-500">Send a beautifully styled PDF of this wishlist</p>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-gray-400 dark:text-gray-500 mb-1.5">
                Recipient Email Address
              </label>
              <input
                type="email"
                required
                placeholder="family@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-4 py-2.5 border border-gray-200 dark:border-gray-800 rounded-xl bg-white dark:bg-gray-950 focus:ring-1 focus:ring-brand-500 outline-none transition text-sm text-gray-800 dark:text-gray-100"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={onClose}
                disabled={loading}
                className="px-4 py-2 text-sm text-gray-500 hover:text-gray-700 dark:hover:text-gray-300 font-medium"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={loading || !email}
                className="flex items-center gap-1.5 px-5 py-2 bg-brand-500 hover:bg-brand-600 disabled:opacity-40 text-white text-sm font-semibold rounded-xl transition shadow-sm"
              >
                {loading ? (
                  <>
                    <Loader2 size={14} className="animate-spin" />
                    <span>Sending...</span>
                  </>
                ) : (
                  <>
                    <Mail size={14} />
                    <span>Send PDF</span>
                  </>
                )}
              </button>
            </div>
          </form>
        </div>
      </div>
    </ModalPortal>
  )
}
