'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { PiggyBank, Target, Plus, Wallet, Sparkles, TrendingUp, ChevronRight, History } from 'lucide-react'
import { useLanguage } from '@/context/LanguageContext'
import { NewGoalModal, LogTransactionModal } from '@/components/SavingsModals'
import SavingsChart from '@/components/SavingsChart'

interface Goal {
  id: string
  title: string
  target_amount: number
  deadline: string
  category: string
}

interface Transaction {
  id: string
  goal_id: string
  amount: number
  description: string
  created_at: string
}

interface Props {
  goals: Goal[]
  transactions: Transaction[]
  userId: string
  totalRecipientBudget: number
  pendingWishlistTotal: number
  monthsUntilChristmas: number
}

export default function SavingsDashboard({
  goals,
  transactions,
  userId,
  totalRecipientBudget,
  pendingWishlistTotal,
  monthsUntilChristmas,
}: Props) {
  const { t } = useLanguage()
  const router = useRouter()

  const [isGoalModalOpen, setIsGoalModalOpen] = useState(false)
  const [selectedGoal, setSelectedGoal] = useState<{ id: string; title: string } | null>(null)
  const [showHistory, setShowHistory] = useState(false)

  const today = new Date()

  // Calculate Metrics
  const totalPool = transactions.reduce((sum, t) => sum + Number(t.amount), 0)
  const totalTarget = goals.reduce((sum, g) => sum + Number(g.target_amount), 0)

  // Calculate savings per goal
  const getGoalSavedAmount = (goalId: string) => {
    return transactions
      .filter((t) => t.goal_id === goalId)
      .reduce((sum, t) => sum + Number(t.amount), 0)
  }

  const monthlyNeededTotal = goals.reduce((sum, g) => {
    const saved = getGoalSavedAmount(g.id)
    const dDate = new Date(g.deadline)
    const mLeft = Math.max(1, Math.ceil((dDate.getTime() - today.getTime()) / (1000 * 3600 * 24 * 30.4)))
    const remaining = Math.max(0, Number(g.target_amount) - saved)
    return sum + (remaining / mLeft)
  }, 0)

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <PiggyBank className="text-brand-500" size={24} />
            <h1 className="text-3xl font-normal tracking-wide text-gray-900 dark:text-white">
              {t('savings_title')}
            </h1>
          </div>
          <p className="text-gray-400 dark:text-gray-500 text-sm">
            {t('savings_subtitle')}
          </p>
        </div>

        <div className="flex gap-2">
          <button
            onClick={() => setShowHistory(!showHistory)}
            className="btn-secondary !py-2 !px-4 !text-xs flex items-center gap-1.5"
          >
            <History size={14} />
            <span>{showHistory ? 'View Goals' : 'Transaction History'}</span>
          </button>

          <button
            onClick={() => setIsGoalModalOpen(true)}
            className="btn-primary !py-2 !px-4 !text-xs flex items-center gap-1.5 shadow-md shadow-brand-500/10"
          >
            <Plus size={14} />
            <span>{t('add_savings_goal')}</span>
          </button>
        </div>
      </div>

      {/* Main Dashboard Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Metric Summaries & Timeline Chart */}
        <div className="lg:col-span-2 space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="card p-5 flex items-center gap-4">
              <div className="w-12 h-12 rounded-2xl bg-brand-500/10 text-brand-500 flex items-center justify-center flex-shrink-0 border border-brand-500/20">
                <Wallet size={22} />
              </div>
              <div>
                <p className="text-xs text-gray-400 font-medium uppercase tracking-wider">{t('total_savings_pool')}</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-white mt-0.5">€{totalPool.toFixed(2)}</p>
              </div>
            </div>

            <div className="card p-5 flex items-center gap-4">
              <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 text-emerald-500 flex items-center justify-center flex-shrink-0 border border-emerald-500/20">
                <TrendingUp size={22} />
              </div>
              <div>
                <p className="text-xs text-gray-400 font-medium uppercase tracking-wider">{t('monthly_target')}</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-white mt-0.5">€{monthlyNeededTotal.toFixed(2)}/mo</p>
              </div>
            </div>

            <div className="card p-5 flex items-center gap-4">
              <div className="w-12 h-12 rounded-2xl bg-purple-500/10 text-purple-500 flex items-center justify-center flex-shrink-0 border border-purple-500/20">
                <Target size={22} />
              </div>
              <div>
                <p className="text-xs text-gray-400 font-medium uppercase tracking-wider">Total Commitments</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-white mt-0.5">€{totalTarget.toFixed(2)}</p>
              </div>
            </div>
          </div>

          {/* Chart Section */}
          <div className="card p-6 space-y-4">
            <div>
              <h2 className="font-semibold text-gray-900 dark:text-white text-base">Savings Growths & Timeline</h2>
              <p className="text-xs text-gray-400 mt-0.5">Accumulated savings balance across all goals</p>
            </div>
            <SavingsChart transactions={transactions} />
          </div>
        </div>

        {/* Smart Auto-Recommendation Card */}
        <div className="space-y-6">
          <div className="card p-6 bg-gradient-to-br from-brand-500/10 via-amber-500/5 to-transparent border border-brand-500/20 space-y-4 h-full flex flex-col justify-between">
            <div className="space-y-3">
              <div className="flex items-center gap-2 text-brand-500 font-semibold text-sm">
                <Sparkles size={18} />
                <span>Smart Recommendation</span>
              </div>
              <p className="text-sm text-gray-600 dark:text-gray-300 leading-relaxed">
                Based on your <strong>{totalRecipientBudget > 0 ? Math.round(totalRecipientBudget / 100) : 0} recipients</strong> and active wishlist items worth <strong>€{pendingWishlistTotal.toFixed(2)}</strong>, we recommend setting aside <strong>€{(totalRecipientBudget / 12).toFixed(2)}/month</strong> to comfortably cover all holiday gifts without December budget stress.
              </p>
            </div>
            <div className="pt-4 border-t border-gray-100 dark:border-gray-800 space-y-2 text-xs text-gray-500">
              <div className="flex justify-between">
                <span>🎯 Annual Target:</span>
                <span className="font-semibold text-gray-700 dark:text-gray-300">€{totalRecipientBudget.toFixed(2)}</span>
              </div>
              <div className="flex justify-between">
                <span>📅 Christmas Target:</span>
                <span className="font-semibold text-gray-700 dark:text-gray-300">€{(totalRecipientBudget / monthsUntilChristmas).toFixed(2)}/mo</span>
              </div>
            </div>
          </div>
        </div>

      </div>

      {/* Conditionally Render History or Goals List */}
      {showHistory ? (
        <div className="card p-6 space-y-4 animate-fade-in">
          <div>
            <h2 className="section-title">Recent Transactions</h2>
            <p className="text-xs text-gray-400 mt-0.5">History of deposits and gift purchases</p>
          </div>

          {transactions.length === 0 ? (
            <p className="text-sm text-gray-400 py-6 text-center">No transaction logs recorded yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-gray-100 dark:border-gray-800 text-xs font-semibold text-gray-400 uppercase tracking-wide">
                    <th className="py-3 px-4">Date</th>
                    <th className="py-3 px-4">Description</th>
                    <th className="py-3 px-4">Goal</th>
                    <th className="py-3 px-4 text-right">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-gray-800/60">
                  {[...transactions]
                    .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
                    .map((t) => {
                      const goal = goals.find((g) => g.id === t.goal_id)
                      const isDeposit = Number(t.amount) > 0
                      return (
                        <tr key={t.id} className="hover:bg-gray-50/50 dark:hover:bg-gray-900/30 transition-colors">
                          <td className="py-3 px-4 text-gray-400 font-mono text-xs">
                            {new Date(t.created_at).toLocaleDateString('en-US', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}
                          </td>
                          <td className="py-3 px-4 font-medium text-gray-900 dark:text-white">
                            {t.description}
                          </td>
                          <td className="py-3 px-4 text-gray-500 dark:text-gray-400">
                            {goal?.title || 'Unknown Goal'}
                          </td>
                          <td className={`py-3 px-4 text-right font-bold font-mono ${isDeposit ? 'text-emerald-500' : 'text-red-500'}`}>
                            {isDeposit ? '+' : ''}€{Number(t.amount).toFixed(2)}
                          </td>
                        </tr>
                      )
                    })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          <h2 className="section-title">Active Savings Goals ({goals.length})</h2>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {goals.map((goal) => {
              const saved = getGoalSavedAmount(goal.id)
              const pct = Math.min(100, Math.round((saved / Number(goal.target_amount)) * 100))
              const remaining = Math.max(0, Number(goal.target_amount) - saved)
              const dDate = new Date(goal.deadline)
              const monthsLeft = Math.max(1, Math.ceil((dDate.getTime() - today.getTime()) / (1000 * 3600 * 24 * 30.4)))
              const monthlyNeeded = (remaining / monthsLeft).toFixed(2)

              return (
                <div key={goal.id} className="card p-5 flex flex-col justify-between space-y-4 transition hover:shadow-md">
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-brand-50 text-brand-700 dark:bg-brand-950/40 dark:text-brand-300">
                        {goal.category}
                      </span>
                      <span className="text-xs text-gray-400 font-mono">Deadline: {goal.deadline}</span>
                    </div>

                    <div>
                      <h3 className="font-semibold text-base text-gray-900 dark:text-gray-100">
                        {goal.title}
                      </h3>
                      <p className="text-xs text-gray-400 mt-1">
                        Target: <span className="font-bold text-gray-800 dark:text-gray-200">€{Number(goal.target_amount).toFixed(2)}</span>
                      </p>
                    </div>

                    {/* Progress Bar */}
                    <div className="space-y-1.5">
                      <div className="flex justify-between text-xs font-semibold">
                        <span className="text-brand-500">€{saved.toFixed(2)} saved</span>
                        <span className="text-gray-400">{pct}%</span>
                      </div>
                      <div className="w-full h-2.5 rounded-full bg-gray-100 dark:bg-gray-800 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-brand-400 to-amber-500 transition-all duration-500"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>

                    <div className="bg-gray-50 dark:bg-gray-900/40 p-3 rounded-xl border border-gray-100 dark:border-gray-800 flex items-center justify-between text-xs">
                      <span className="text-gray-500">Monthly Contribution:</span>
                      <span className="font-bold text-gray-900 dark:text-white">€{monthlyNeeded}/mo</span>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-gray-100 dark:border-gray-800 flex items-center justify-between">
                    <span className="text-xs text-gray-400">Remaining: €{remaining.toFixed(2)}</span>
                    <button
                      type="button"
                      onClick={() => setSelectedGoal({ id: goal.id, title: goal.title })}
                      className="btn-secondary !py-1.5 !px-3 !text-xs flex items-center gap-1"
                    >
                      <Plus size={12} /> Log Deposit
                    </button>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      )}

      {/* Modals */}
      <NewGoalModal
        isOpen={isGoalModalOpen}
        onClose={() => setIsGoalModalOpen(false)}
        onSuccess={() => router.refresh()}
        userId={userId}
      />

      {selectedGoal && (
        <LogTransactionModal
          isOpen={!!selectedGoal}
          onClose={() => setSelectedGoal(null)}
          onSuccess={() => router.refresh()}
          goalId={selectedGoal.id}
          goalTitle={selectedGoal.title}
          userId={userId}
        />
      )}
    </div>
  )
}
