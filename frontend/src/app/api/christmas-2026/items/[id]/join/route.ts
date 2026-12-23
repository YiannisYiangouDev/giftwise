import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { getAdminClient } from '@/lib/supabase/admin'
import { displayNameOf, tableClient, SHARES_TABLE, type XmasItem } from '@/lib/christmas26'

type Ctx = { params: Promise<{ id: string }> }

async function getItem(id: string): Promise<XmasItem | null> {
  const { data } = await tableClient(getAdminClient()).select('*').eq('id', id).maybeSingle()
  return data as XmasItem | null
}

const canJoin = (row: XmasItem | null, userId: string) =>
  !!row && !!row.claimed_by && row.claimed_by !== userId && row.share_open && !row.purchased_at

/** Share the cost of a gift that its claimer has opened for sharing. */
export async function POST(_req: NextRequest, ctx: Ctx) {
  const { id } = await ctx.params
  const sc = await createClient()
  const { data: { user } } = await sc.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const row = await getItem(id)
  if (!row) return NextResponse.json({ error: 'Not found' }, { status: 404 })
  // Checked first and worded the same in every state, so the owner learns nothing from it.
  if (row.user_id === user.id) return NextResponse.json({ error: 'You cannot join your own gift' }, { status: 403 })
  if (!canJoin(row, user.id)) return NextResponse.json({ error: 'This gift is not open for sharing' }, { status: 409 })

  const shares = tableClient(getAdminClient(), SHARES_TABLE)
  const { error } = await shares.insert({ item_id: id, user_id: user.id, user_name: displayNameOf(user) })
  if (error && error.code !== '23505') return NextResponse.json({ error: 'Join failed' }, { status: 500 })

  // The claim may have changed in the meantime.
  if (!canJoin(await getItem(id), user.id)) {
    await shares.delete().eq('item_id', id).eq('user_id', user.id)
    return NextResponse.json({ error: 'This gift is not open for sharing' }, { status: 409 })
  }
  return NextResponse.json({ success: true })
}

/** Leave again, until the gift has been bought. */
export async function DELETE(_req: NextRequest, ctx: Ctx) {
  const { id } = await ctx.params
  const sc = await createClient()
  const { data: { user } } = await sc.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const row = await getItem(id)
  if (row && row.user_id !== user.id && row.purchased_at)
    return NextResponse.json({ error: 'This gift has already been bought' }, { status: 409 })

  const { data, error } = await tableClient(getAdminClient(), SHARES_TABLE)
    .delete().eq('item_id', id).eq('user_id', user.id).select('item_id')
  if (error) return NextResponse.json({ error: 'Leave failed' }, { status: 500 })
  if (!data?.length) return NextResponse.json({ error: 'You have not joined this gift' }, { status: 403 })
  return NextResponse.json({ success: true })
}
