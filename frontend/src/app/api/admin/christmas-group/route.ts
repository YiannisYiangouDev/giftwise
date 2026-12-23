import { NextRequest, NextResponse } from 'next/server'
import { getAdminStatus } from '@/lib/admin-auth'
import { getAdminClient } from '@/lib/supabase/admin'

export const dynamic = 'force-dynamic'

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

/** Puts a member in or out of the Christmas group. Their gifts and messages are kept either way. */
export async function POST(req: NextRequest) {
  const { user, isAdmin } = await getAdminStatus()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  if (!isAdmin) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

  const body = (await req.json().catch(() => null)) as { userId?: unknown; included?: unknown } | null
  if (typeof body?.userId !== 'string' || !UUID.test(body.userId) || typeof body.included !== 'boolean')
    return NextResponse.json({ error: 'Invalid request' }, { status: 400 })

  // Supabase merges app_metadata, so the other values stay as they are.
  const { error } = await getAdminClient().auth.admin.updateUserById(body.userId, {
    app_metadata: { christmas_2026: body.included },
  })
  if (error) return NextResponse.json({ error: 'Could not save' }, { status: error.status === 404 ? 404 : 500 })
  return NextResponse.json({ included: body.included })
}
