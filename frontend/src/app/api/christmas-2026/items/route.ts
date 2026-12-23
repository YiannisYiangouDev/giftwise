import { after, NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { getAdminStatus } from '@/lib/admin-auth'
import { getAdminClient } from '@/lib/supabase/admin'
import { toPublic, validateGift, displayNameOf, tableClient, SHARES_TABLE, type Member, type XmasItem, type XmasShare } from '@/lib/christmas26'
import { inChristmasGroup } from '@/lib/christmas-group'
import { newWishNotification } from '@/lib/new-wish-jokes'
import { sendPushToChristmasGroup } from '@/lib/push-helper'

export const dynamic = 'force-dynamic'

/** List every family member's Christmas gifts, grouped data flattened.
 *  Claim fields are masked per-viewer server-side before serialization. */
export async function GET() {
  const { user, isAdmin } = await getAdminStatus()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const admin = getAdminClient()
  const [{ data, error }, { data: shares, error: sharesError }, users] = await Promise.all([
    tableClient(admin).select('*').order('owner_name', { ascending: true }).order('created_at', { ascending: true }),
    tableClient(admin, SHARES_TABLE).select('*').order('created_at', { ascending: true }),
    admin.auth.admin.listUsers({ page: 1, perPage: 1000 }),
  ])
  if (error || sharesError) return NextResponse.json({ error: 'Database error' }, { status: 500 })

  const out = new Set((users.data?.users ?? []).filter(u => !inChristmasGroup(u)).map(u => u.id))
  const items = ((data ?? []) as XmasItem[]).filter(r => !out.has(r.user_id)).map(r => toPublic(r, user.id, (shares ?? []) as XmasShare[]))
  // Without the list of people the page still works; it then shows only people who have gifts.
  const members: Member[] = (users.data?.users ?? []).filter(inChristmasGroup).map(u => {
    const name = u.user_metadata?.full_name
    return { id: u.id, name: typeof name === 'string' ? name.trim().slice(0, 80) : '' }
  })
  return NextResponse.json({ items, members, canEditAll: isAdmin })
}

const QUIET_MS = 30 * 60 * 1000

/** Tells the others about a new wish, once when someone adds several in a row. */
async function announceWish(item: XmasItem & { created_at: string }) {
  const { data, error } = await tableClient(getAdminClient())
    .select('id, created_at').eq('user_id', item.user_id).order('created_at', { ascending: false }).limit(20)
  if (error) return
  const since = Date.parse(item.created_at) - QUIET_MS
  const recent = (data as { id: string; created_at: string }[]).some(r => r.id !== item.id && Date.parse(r.created_at) > since)
  if (!recent) await sendPushToChristmasGroup(item.user_id, newWishNotification(item.owner_name, item.user_id))
}

/** Add a gift to the caller's own list. */
export async function POST(req: NextRequest) {
  const sc = await createClient()
  const { data: { user } } = await sc.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { errors, name, url, image, price, note, priority } = validateGift(await req.json().catch(() => ({})))
  if (errors.length) return NextResponse.json({ error: errors.join('; ') }, { status: 400 })

  const { data, error } = await tableClient(getAdminClient())
    .insert({
      user_id: user.id,
      owner_name: displayNameOf(user),
      product_name: name,
      product_url: url,
      image_url: image,
      price_eur: price,
      note,
      priority,
    })
    .select('*')
    .single()
  if (error) return NextResponse.json({ error: 'Insert failed' }, { status: 500 })
  after(() => announceWish(data as XmasItem & { created_at: string }))
  return NextResponse.json({ item: toPublic(data as XmasItem, user.id) }, { status: 201 })
}