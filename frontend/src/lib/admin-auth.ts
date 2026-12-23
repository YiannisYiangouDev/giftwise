import { createClient } from '@/lib/supabase/server'

export function isEnvAdmin(email?: string | null): boolean {
  if (!email) return false
  return (process.env.ADMIN_EMAILS || '')
    .split(',')
    .map(e => e.trim().toLowerCase())
    .filter(Boolean)
    .includes(email.toLowerCase())
}

/** Resolves the signed-in user and whether they are an admin (admins table, or ADMIN_EMAILS bootstrap). */
export async function getAdminStatus() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { supabase, user: null, isAdmin: false }
  if (isEnvAdmin(user.email)) return { supabase, user, isAdmin: true }
  const { data } = await supabase.from('admins').select('user_id').eq('user_id', user.id).maybeSingle()
  return { supabase, user, isAdmin: !!data }
}
