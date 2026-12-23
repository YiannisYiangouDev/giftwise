import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { getAdminClient } from '@/lib/supabase/admin'
import { tableClient } from '@/lib/christmas26'

type Ctx = { params: Promise<{ id: string }> }

/** Delete only your own message. */
export async function DELETE(_req: NextRequest, ctx: Ctx) {
  const { id } = await ctx.params
  const sc = await createClient()
  const { data: { user } } = await sc.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const { data, error } = await tableClient(getAdminClient(), 'christmas_2026_messages').delete()
    .eq('id', id)
    .eq('user_id', user.id)
    .select('id')
  if (error) return NextResponse.json({ error: 'Delete failed' }, { status: 500 })
  if (!data?.length) return NextResponse.json({ error: 'Not your message' }, { status: 403 })
  return NextResponse.json({ success: true })
}