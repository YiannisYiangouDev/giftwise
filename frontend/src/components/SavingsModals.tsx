'use client'

import { useState } from 'react'
import ModalPortal from '@/components/ModalPortal'
import { X, Loader2, PiggyBank, Target } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { useToast } from '@/components/Toast'
import { useLanguage } from '@/context/LanguageContext'

interface NewGoalModalProps {
  isOpen: boolean
  onClose: () => void
  onSuccess: () => void
  userId: string
}

export function NewGoalModal({ isOpen, onClose, onSuccess, userId }: NewGoalModalProps) {
  const { t } = useLanguage()
  const { toast } = useToast()
  const supabase = createClient()

  const [title, setTitle] = useState('')
  const [category, setCategory] = useState('Holiday')
  const [targetAmount, setTargetAmount] = useState('')
  const [deadline, setDeadline] = useState('')
  const [submitting, setSubmitting] = useState(false)

  if (!isOpen) return null

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!title.trim() || !targetAmount || !deadline) {
      toast('Please fill in all required fields.')
      return
    }

    const parsedAmount = parseFloat(targetAmount)
    if (isNaN(parsedAmount) || parsedAmount <= 0) {
      toast('Please enter a valid target amount.')
      return
    }

    setSubmitting(true)
    try {
      const { error } = await supabase.from('savings_goals').insert({
        user_id: userId,
        title: title.trim(),
        target_amount: parsedAmount,
        deadline,
        category,
      })

      if (error) throw error

      toast('Savings goal created successfully!')
      onSuccess()
      onClose()
      // Reset form
      setTitle('')
      setCategory('Holiday')
      setTargetAmount('')
      setDeadline('')
    } catch (err: any) {
      console.error(err)
      toast(err.message || 'Failed to create savings goal.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <ModalPortal>
      <div className="fixed inset-0 z-50 flex items-center justify-center safe-modal bg-gray-950/40 backdrop-blur-sm animate-fade-in">
        <div className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-3xl w-full max-w-md p-6 shadow-xl relative animate-scale-in">
          <button
            onClick={onClose}
            className="absolute top-4 right-4 p-1.5 rounded-xl hover:bg-gray-50 dark:hover:bg-gray-800 text-gray-400 transition"
          >
            <X size={18} />
          </button>

          <div className="flex items-center gap-3 mb-6">
            <div className="w-10 h-10 rounded-2xl bg-brand-500/10 text-brand-500 flex items-center justify-center">
              <Target size={20} />
            </div>
            <div>
              <h3 className="font-bold text-lg text-gray-900 dark:text-white">
                {t('add_savings_goal')}
              </h3>
              <p className="text-xs text-gray-400">Define a target and date for your celebration</p>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-gray-400 mb-1.5 uppercase tracking-wide">
                Goal Name / Event
              </label>
              <input
                type="text"
                required
                placeholder="e.g. Christmas 2026, Sophia's Wedding"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full px-4 py-2.5 text-sm rounded-2xl border border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-950 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-gray-400 mb-1.5 uppercase tracking-wide">
                  Category
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full px-4 py-2.5 text-sm rounded-2xl border border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-950 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500"
                >
                  <option value="Holiday">Holiday 🎄</option>
                  <option value="Celebration">Celebration 💍</option>
                  <option value="Recurring">Recurring 🎂</option>
                  <option value="Travel">Travel ✈️</option>
                  <option value="Custom">Custom ✨</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-400 mb-1.5 uppercase tracking-wide">
                  Target Budget
                </label>
                <div className="relative">
                  <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 text-sm">€</span>
                  <input
                    type="number"
                    required
                    step="0.01"
                    min="0.01"
                    placeholder="0.00"
                    value={targetAmount}
                    onChange={(e) => setTargetAmount(e.target.value)}
                    className="w-full pl-8 pr-4 py-2.5 text-sm rounded-2xl border border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-950 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500"
                  />
                </div>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-400 mb-1.5 uppercase tracking-wide">
                Target Deadline Date
              </label>
              <input
                type="date"
                required
                value={deadline}
                onChange={(e) => setDeadline(e.target.value)}
                className="w-full px-4 py-2.5 text-sm rounded-2xl border border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-950 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500"
              />
            </div>

            <div className="pt-2 flex gap-3">
              <button
                type="button"
                onClick={onClose}
                className="flex-1 px-4 py-2.5 rounded-2xl border border-gray-200 dark:border-gray-800 hover:bg-gray-50 dark:hover:bg-gray-850 text-sm font-semibold text-gray-600 dark:text-gray-300 transition"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="flex-1 px-4 py-2.5 rounded-2xl bg-brand-500 hover:bg-brand-600 text-white text-sm font-semibold transition flex items-center justify-center gap-1.5 shadow-md shadow-brand-500/10"
              >
                {submitting ? (
                  <>
                    <Loader2 className="animate-spin" size={16} />
                    Saving...
                  </>
                ) : (
                  'Create Goal'
                )}
              </button>
            </div>
          </form>
        </div>
      </div>
    </ModalPortal>
  )
}

interface LogTransactionModalProps {
  isOpen: boolean
  onClose: () => void
  onSuccess: () => void
  goalId: string
  goalTitle: string
  userId: string
}

export function LogTransactionModal({
  isOpen,
  onClose,
  onSuccess,
  goalId,
  goalTitle,
  userId,
}: LogTransactionModalProps) {
  const { toast } = useToast()
  const supabase = createClient()

  const [type, setType] = useState<'deposit' | 'withdrawal'>('deposit')
  const [amount, setAmount] = useState('')
  const [description, setDescription] = useState('')
  const [submitting, setSubmitting] = useState(false)

  if (!isOpen) return null

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!amount) {
      toast('Please enter an amount.')
      return
    }

    const parsedAmount = parseFloat(amount)
    if (isNaN(parsedAmount) || parsedAmount <= 0) {
      toast('Please enter a valid positive number.')
      return
    }

    // Deposits add (+) to balance; withdrawals subtract (-) from balance
    const finalAmount = type === 'deposit' ? parsedAmount : -parsedAmount

    setSubmitting(true)
    try {
      const { error } = await supabase.from('savings_transactions').insert({
        goal_id: goalId,
        user_id: userId,
        amount: finalAmount,
        description: description.trim() || (type === 'deposit' ? 'Savings Deposit' : 'Gift Purchase Withdrawal'),
      })

      if (error) throw error

      toast('Transaction logged successfully!')
      onSuccess()
      onClose()
      // Reset
      setAmount('')
      setDescription('')
      setType('deposit')
    } catch (err: any) {
      console.error(err)
      toast(err.message || 'Failed to log transaction.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <ModalPortal>
      <div className="fixed inset-0 z-50 flex items-center justify-center safe-modal bg-gray-950/40 backdrop-blur-sm animate-fade-in">
        <div className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-3xl w-full max-w-md p-6 shadow-xl relative animate-scale-in">
          <button
            onClick={onClose}
            className="absolute top-4 right-4 p-1.5 rounded-xl hover:bg-gray-50 dark:hover:bg-gray-800 text-gray-400 transition"
          >
            <X size={18} />
          </button>

          <div className="flex items-center gap-3 mb-6">
            <div className="w-10 h-10 rounded-2xl bg-amber-500/10 text-amber-500 flex items-center justify-center">
              <PiggyBank size={20} />
            </div>
            <div>
              <h3 className="font-bold text-lg text-gray-900 dark:text-white">
                Log Transaction
              </h3>
              <p className="text-xs text-gray-400 truncate max-w-[280px]">Goal: {goalTitle}</p>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-gray-400 mb-1.5 uppercase tracking-wide">
                Transaction Type
              </label>
              <div className="grid grid-cols-2 gap-2 bg-gray-50 dark:bg-gray-950 p-1.5 rounded-2xl border border-gray-200/50 dark:border-gray-800/40">
                <button
                  type="button"
                  onClick={() => setType('deposit')}
                  className={`py-2 text-xs font-semibold rounded-xl transition ${
                    type === 'deposit'
                      ? 'bg-white dark:bg-gray-800 text-brand-500 shadow-sm border border-gray-100/50 dark:border-gray-700/30'
                      : 'text-gray-500 hover:text-gray-900 dark:hover:text-gray-200'
                  }`}
                >
                  Deposit 💰
                </button>
                <button
                  type="button"
                  onClick={() => setType('withdrawal')}
                  className={`py-2 text-xs font-semibold rounded-xl transition ${
                    type === 'withdrawal'
                      ? 'bg-white dark:bg-gray-800 text-red-500 shadow-sm border border-gray-100/50 dark:border-gray-700/30'
                      : 'text-gray-500 hover:text-red-500 dark:hover:text-red-400'
                  }`}
                >
                  Withdrawal 💸
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-400 mb-1.5 uppercase tracking-wide">
                Amount
              </label>
              <div className="relative">
                <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 text-sm">€</span>
                <input
                  type="number"
                  required
                  step="0.01"
                  min="0.01"
                  placeholder="0.00"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  className="w-full pl-8 pr-4 py-2.5 text-sm rounded-2xl border border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-950 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-400 mb-1.5 uppercase tracking-wide">
                Description / Notes
              </label>
              <input
                type="text"
                placeholder={type === 'deposit' ? 'e.g. Monthly transfer, spare change' : 'e.g. Bought Lego set, purchased wine'}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full px-4 py-2.5 text-sm rounded-2xl border border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-950 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500"
              />
            </div>

            <div className="pt-2 flex gap-3">
              <button
                type="button"
                onClick={onClose}
                className="flex-1 px-4 py-2.5 rounded-2xl border border-gray-200 dark:border-gray-800 hover:bg-gray-50 dark:hover:bg-gray-850 text-sm font-semibold text-gray-600 dark:text-gray-300 transition"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className={`flex-1 px-4 py-2.5 rounded-2xl text-white text-sm font-semibold transition flex items-center justify-center gap-1.5 shadow-md ${
                  type === 'deposit'
                    ? 'bg-brand-500 hover:bg-brand-600 shadow-brand-500/10'
                    : 'bg-red-500 hover:bg-red-600 shadow-red-500/10'
                }`}
              >
                {submitting ? (
                  <>
                    <Loader2 className="animate-spin" size={16} />
                    Saving...
                  </>
                ) : type === 'deposit' ? (
                  'Log Deposit'
                ) : (
                  'Log Withdrawal'
                )}
              </button>
            </div>
          </form>
        </div>
      </div>
    </ModalPortal>
  )
}
