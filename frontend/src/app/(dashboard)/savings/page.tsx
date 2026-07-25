import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import SavingsDashboard from '@/components/SavingsDashboard'

export default async function SavingsPage() {
  const supabase = await createClient()

  // 1. Get authenticated user
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) {
    redirect('/login')
  }

  // 2. Fetch recipients and wishlists for smart savings calculation
  const { data: recipients } = await supabase
    .from('recipients')
    .select('id, name, budget_max')

  const { data: wishlistItems } = await supabase
    .from('wishlist_items')
    .select('target_price, current_best_price, status')

  // Calculate annual gift commitment
  const totalRecipientBudget = (recipients ?? []).reduce((sum, r) => sum + (r.budget_max || 100), 0)
  const pendingWishlistTotal = (wishlistItems ?? [])
    .filter(i => i.status === 'wanted')
    .reduce((sum, i) => sum + (i.current_best_price || i.target_price || 0), 0)

  const currentYear = new Date().getFullYear()
  const christmasDate = new Date(`${currentYear}-12-25`)
  const today = new Date()
  const monthsUntilChristmas = Math.max(1, Math.ceil((christmasDate.getTime() - today.getTime()) / (1000 * 3600 * 24 * 30.4)))

  // 3. Fetch savings goals
  let { data: goals, error: goalsError } = await supabase
    .from('savings_goals')
    .select('*')
    .order('deadline', { ascending: true })

  // 4. Seeding onboarding default goals if none exist
  if (!goals || goals.length === 0) {
    const defaultGoals = [
      {
        user_id: user.id,
        title: 'Christmas & New Year Gifts 🎄',
        target_amount: totalRecipientBudget > 0 ? totalRecipientBudget : 600,
        deadline: `${currentYear}-12-25`,
        category: 'Holiday',
      },
      {
        user_id: user.id,
        title: 'Family Weddings & Anniversaries 💍',
        target_amount: 350,
        deadline: `${currentYear}-09-15`,
        category: 'Celebration',
      },
      {
        user_id: user.id,
        title: 'Birthdays & Name Days Pool 🎂',
        target_amount: 400,
        deadline: `${currentYear}-11-30`,
        category: 'Recurring',
      },
    ]

    const { error: seedError } = await supabase.from('savings_goals').insert(defaultGoals)
    if (!seedError) {
      // Refetch
      const { data: refetched } = await supabase
        .from('savings_goals')
        .select('*')
        .order('deadline', { ascending: true })
      if (refetched) {
        goals = refetched
      }
    }
  }

  // 5. Fetch all savings transactions for active user
  const { data: transactions } = await supabase
    .from('savings_transactions')
    .select('*')
    .eq('user_id', user.id)
    .order('created_at', { ascending: false })

  return (
    <div className="page-enter">
      <SavingsDashboard
        goals={goals ?? []}
        transactions={transactions ?? []}
        userId={user.id}
        totalRecipientBudget={totalRecipientBudget}
        pendingWishlistTotal={pendingWishlistTotal}
        monthsUntilChristmas={monthsUntilChristmas}
      />
    </div>
  )
}
