import { NextRequest, NextResponse } from 'next/server'
import { getAdminStatus } from '@/lib/admin-auth'
import { getAdminClient } from '@/lib/supabase/admin'
import { toPublic, validateGift, tableClient, type XmasItem } from '@/lib/christmas26'

type Ctx = { params: Promise<{ id: string }> }

async function resolve(ctx: Ctx) {
  const { id } = await ctx.params
  const { user, isAdmin } = await getAdminStatus()
  if (!user) return { user: null, isAdmin, row: null as XmasItem | null, admin: null }
  const admin = tableClient(getAdminClient())
  const { data: row } = await admin.select('*').eq('id', id).maybeSingle()
  return { user, isAdmin, row: row as unknown as XmasItem | null, admin }
}

/** Edit your own gift; admins can edit anyone's. */
export async function PATCH(req: NextRequest, ctx: Ctx) {
  const { user, isAdmin, row, admin } = await resolve(ctx)
  if (!user || !admin) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  if (!row) return NextResponse.json({ error: 'Not found' }, { status: 404 })
  if (row.user_id !== user.id && !isAdmin) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

  const { errors, name, url, image, price, note, priority } = validateGift(await req.json().catch(() => ({})))
  if (errors.length) return NextResponse.json({ error: errors.join('; ') }, { status: 400 })

  const { id } = await ctx.params
  const { data, error } = await admin
    .update({ product_name: name, product_url: url, image_url: image, price_eur: price, note, priority, updated_at: new Date().toISOString() })
    .eq('id', id)
    .eq('user_id', row.user_id) // double guard
    .select('*')
    .single()
  if (error) return NextResponse.json({ error: 'Update failed' }, { status: 500 })
  return NextResponse.json({ item: toPublic(data as XmasItem, user.id) })
}

/** Delete your own gift; admins can delete anyone's. */
export async function DELETE(_req: NextRequest, ctx: Ctx) {
  const { user, isAdmin, row, admin } = await resolve(ctx)
  if (!user || !admin) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  if (!row) return NextResponse.json({ error: 'Not found' }, { status: 404 })
  if (row.user_id !== user.id && !isAdmin) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

  const { id } = await ctx.params
  const { error } = await admin.delete().eq('id', id).eq('user_id', row.user_id)
  if (error) return NextResponse.json({ error: 'Delete failed' }, { status: 500 })
  return NextResponse.json({ success: true })
}