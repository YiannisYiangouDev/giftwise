import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { getAdminClient } from '@/lib/supabase/admin'
import { tableClient } from '@/lib/christmas26'

type Ctx = { params: Promise<{ id: string }> }

/** Only the person who claimed the gift may mark it bought. updated_at is left alone: the owner must not notice. */
async function setPurchased(ctx: Ctx, purchased_at: string | null) {
  const { id } = await ctx.params
  const sc = await createClient()
  const { data: { user } } = await sc.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { data, error } = await tableClient(getAdminClient())
    .update({ purchased_at })
    .eq('id', id)
    .eq('claimed_by', user.id)
    .select('id')
  if (error) return NextResponse.json({ error: 'Update failed' }, { status: 500 })
  if (!data?.length) return NextResponse.json({ error: 'Not your claim' }, { status: 403 })
  return NextResponse.json({ success: true })
}

export async function POST(_req: NextRequest, ctx: Ctx) {
  return setPurchased(ctx, new Date().toISOString())
}

export async function DELETE(_req: NextRequest, ctx: Ctx) {
  return setPurchased(ctx, null)
}
