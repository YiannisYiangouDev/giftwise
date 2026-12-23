import { NextRequest, NextResponse } from 'next/server'
import { getAdminStatus, isEnvAdmin } from '@/lib/admin-auth'
import { getAdminClient } from '@/lib/supabase/admin'
import { generateTempPassword } from '@/lib/temp-password'

export const dynamic = 'force-dynamic'

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

/** Sets a one-time temporary password for a member. Returned once, never logged or stored. */
export async function POST(req: NextRequest) {
  const { user, isAdmin } = await getAdminStatus()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  if (!isAdmin) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

  const { userId } = (await req.json().catch(() => ({}))) as { userId?: unknown }
  if (typeof userId !== 'string' || !UUID.test(userId))
    return NextResponse.json({ error: 'Invalid user' }, { status: 400 })
  if (userId === user.id)
    return NextResponse.json({ error: 'You cannot reset your own password here' }, { status: 403 })

  const admin = getAdminClient()
  const { data: target, error: targetError } = await admin.auth.admin.getUserById(userId)
  if (targetError || !target?.user) return NextResponse.json({ error: 'User not found' }, { status: 404 })

  const { data: adminRow, error: adminError } = await admin.from('admins').select('user_id').eq('user_id', userId).maybeSingle()
  if (adminError) return NextResponse.json({ error: 'Could not check this user' }, { status: 500 })
  if (adminRow || isEnvAdmin(target.user.email))
    return NextResponse.json({ error: 'Admin passwords cannot be reset here' }, { status: 403 })

  const password = generateTempPassword()
  const { error } = await admin.auth.admin.updateUserById(userId, {
    password,
    app_metadata: { must_change_password: true },
  })
  if (error) return NextResponse.json({ error: 'Could not reset the password' }, { status: 500 })

  return NextResponse.json({ password }, { headers: { 'Cache-Control': 'no-store' } })
}
