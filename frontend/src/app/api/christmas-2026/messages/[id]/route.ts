import { NextRequest, NextResponse } from 'next/server'
import { getAdminStatus } from '@/lib/admin-auth'
import { getAdminClient } from '@/lib/supabase/admin'
import { tableClient } from '@/lib/christmas26'

type Ctx = { params: Promise<{ id: string }> }

/** Delete your own message; admins can delete anyone's. */
export async function DELETE(_req: NextRequest, ctx: Ctx) {
  const { id } = await ctx.params
  const { user, isAdmin } = await getAdminStatus()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const own = tableClient(getAdminClient(), 'christmas_2026_messages').delete().eq('id', id)
  const { data, error } = await (isAdmin ? own : own.eq('user_id', user.id)).select('id')
  if (error) return NextResponse.json({ error: 'Delete failed' }, { status: 500 })
  if (!data?.length) return NextResponse.json({ error: 'Not your message' }, { status: 403 })
  return NextResponse.json({ success: true })
}