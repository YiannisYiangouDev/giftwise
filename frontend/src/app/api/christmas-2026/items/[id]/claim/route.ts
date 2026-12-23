import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { getAdminClient } from '@/lib/supabase/admin'
import { displayNameOf, tableClient, SHARES_TABLE, type XmasShare } from '@/lib/christmas26'

type Ctx = { params: Promise<{ id: string }> }

/** "I'm buying this" — atomic single claim; owner may not claim their own gift. */
export async function POST(_req: NextRequest, ctx: Ctx) {
  const { id } = await ctx.params
  const sc = await createClient()
  const { data: { user } } = await sc.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const admin = tableClient(getAdminClient())
  const { data: row } = await admin.select('id,user_id').eq('id', id).maybeSingle()
  if (!row) return NextResponse.json({ error: 'Not found' }, { status: 404 })
  if ((row as { id: string; user_id: string }).user_id === user.id)
    return NextResponse.json({ error: 'You cannot claim your own gift' }, { status: 403 })

  // Atomic: first writer wins, races get 409.
  const { data: updated, error } = await admin
    .update({
      claimed_by: user.id,
      claimed_by_name: displayNameOf(user),
      claimed_at: new Date().toISOString(),
      purchased_at: null,
      share_open: false,
    })
    .eq('id', id)
    .is('claimed_by', null)
    .select('id')
    .maybeSingle()
  if (error) return NextResponse.json({ error: 'Claim failed' }, { status: 500 })
  if (!updated) return NextResponse.json({ error: 'Already claimed' }, { status: 409 })
  // Nobody can have joined a claim that has just started; clears leftovers of an earlier one.
  await tableClient(getAdminClient(), SHARES_TABLE).delete().eq('item_id', id)
  return NextResponse.json({ success: true })
}

/** Undo — only the claimant may release the claim. If others share the gift, the first of them takes it over. */
export async function DELETE(_req: NextRequest, ctx: Ctx) {
  const { id } = await ctx.params
  const sc = await createClient()
  const { data: { user } } = await sc.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const shares = tableClient(getAdminClient(), SHARES_TABLE)
  const { data: joined, error: sharesError } = await shares
    .select('*').eq('item_id', id).order('created_at', { ascending: true }).limit(1)
  if (sharesError) return NextResponse.json({ error: 'Unclaim failed' }, { status: 500 })
  const next = ((joined ?? []) as XmasShare[])[0]

  const { data, error } = await tableClient(getAdminClient())
    .update(next
      ? { claimed_by: next.user_id, claimed_by_name: next.user_name, claimed_at: new Date().toISOString(), purchased_at: null }
      : { claimed_by: null, claimed_by_name: null, claimed_at: null, purchased_at: null, share_open: false })
    .eq('id', id)
    .eq('claimed_by', user.id) // only the claimant can undo
    .select('id')
  if (error) return NextResponse.json({ error: 'Unclaim failed' }, { status: 500 })
  if (!data?.length) return NextResponse.json({ error: 'Not your claim' }, { status: 403 })

  const leftover = shares.delete().eq('item_id', id)
  await (next ? leftover.eq('user_id', next.user_id) : leftover)
  return NextResponse.json({ success: true })
}