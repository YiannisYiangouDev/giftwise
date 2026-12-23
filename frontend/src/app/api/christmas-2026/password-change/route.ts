import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { getAdminClient } from '@/lib/supabase/admin'

export const dynamic = 'force-dynamic'

/** First-login flow for invited family members: set a personal password
 *  (optionally fixing the display name), then clear must_change_password
 *  server-side. Supabase hashes the password itself. */
export async function POST(req: NextRequest) {
  const sc = await createClient()
  const { data: { user } } = await sc.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const body = (await req.json().catch(() => ({}))) as { password?: unknown; full_name?: unknown }
  const password = typeof body.password === 'string' ? body.password : ''
  const fullName = typeof body.full_name === 'string' ? body.full_name.trim().slice(0, 80) : ''

  if (password.length < 8)
    return NextResponse.json({ error: 'Password must be at least 8 characters' }, { status: 400 })
  if (!fullName)
    return NextResponse.json({ error: 'Please enter your name' }, { status: 400 })

  const { error } = await sc.auth.updateUser({ password })
  if (error) return NextResponse.json({ error: 'Could not change password' }, { status: 400 })

  const meta = { ...(user.user_metadata ?? {}), full_name: fullName }
  const { error: adminErr } = await getAdminClient().auth.admin.updateUserById(user.id, {
    user_metadata: meta,
    app_metadata: { must_change_password: false },
  })
  if (adminErr) return NextResponse.json({ error: 'Could not finish setup' }, { status: 500 })

  return NextResponse.json({ success: true })
}
