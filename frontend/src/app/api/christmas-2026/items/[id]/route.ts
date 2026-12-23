import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { getAdminClient } from '@/lib/supabase/admin'
import { toPublic, validateGift, tableClient, type XmasItem } from '@/lib/christmas26'

type Ctx = { params: Promise<{ id: string }> }

async function resolve(ctx: Ctx) {
  const { id } = await ctx.params
  const sc = await createClient()
  const { data: { user } } = await sc.auth.getUser()
  if (!user) return { user: null, row: null as XmasItem | null, admin: null }
  const admin = tableClient(getAdminClient())
  const { data: row } = await admin.select('*').eq('id', id).maybeSingle()
  return { user, row: row as unknown as XmasItem | null, admin }
}

/** Edit own gift only. */
export async function PATCH(req: NextRequest, ctx: Ctx) {
  const { user, row, admin } = await resolve(ctx)
  if (!user || !admin) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  if (!row) return NextResponse.json({ error: 'Not found' }, { status: 404 })
  if (row.user_id !== user.id) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

  const { errors, name, url, image, price, note, priority } = validateGift(await req.json().catch(() => ({})))
  if (errors.length) return NextResponse.json({ error: errors.join('; ') }, { status: 400 })

  const { id } = await ctx.params
  const { data, error } = await admin
    .update({ product_name: name, product_url: url, image_url: image, price_eur: price, note, priority, updated_at: new Date().toISOString() })
    .eq('id', id)
    .eq('user_id', user.id) // double guard
    .select('*')
    .single()
  if (error) return NextResponse.json({ error: 'Update failed' }, { status: 500 })
  return NextResponse.json({ item: toPublic(data as XmasItem, user.id) })
}

/** Delete own gift only. */
export async function DELETE(_req: NextRequest, ctx: Ctx) {
  const { user, row, admin } = await resolve(ctx)
  if (!user || !admin) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  if (!row) return NextResponse.json({ error: 'Not found' }, { status: 404 })
  if (row.user_id !== user.id) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

  const { id } = await ctx.params
  const { error } = await admin.delete().eq('id', id).eq('user_id', user.id)
  if (error) return NextResponse.json({ error: 'Delete failed' }, { status: 500 })
  return NextResponse.json({ success: true })
}