import type { SupabaseClient } from '@supabase/supabase-js'

export const TABLE = 'christmas_2026_items' as const

/** Everyone with an account, for the list of people. Names only, never emails. */
export interface Member { id: string; name: string }

export interface XmasItem {
  id: string
  user_id: string
  owner_name: string
  product_name: string
  product_url: string | null
  image_url: string | null
  price_eur: number | null
  note: string | null
  priority: 'low' | 'medium' | 'high'
}

/** What a client may ever receive. An allow-list: other columns (old claims, updated_at) never leave the server. */
export function toPublic(row: XmasItem): XmasItem {
  return {
    id: row.id,
    user_id: row.user_id,
    owner_name: row.owner_name,
    product_name: row.product_name,
    product_url: row.product_url,
    image_url: row.image_url ?? null,
    price_eur: row.price_eur,
    note: row.note,
    priority: row.priority,
  }
}

/** Returns trimmed URL, null for empty, or false when invalid/non-http(s). */
export function sanitizeUrl(raw: unknown): string | null | false {
  if (raw === null || raw === undefined || raw === '') return null
  if (typeof raw !== 'string' || raw.length > 2048) return false
  let u: URL
  try { u = new URL(raw.trim()) } catch { return false }
  if (u.protocol !== 'http:' && u.protocol !== 'https:') return false
  return u.toString()
}

export interface ValidatedGift {
  errors: string[]
  name: string
  url: string | null
  image: string | null
  price: number | null
  note: string | null
  priority: 'low' | 'medium' | 'high'
}

export function validateGift(body: unknown): ValidatedGift {
  const b = (body ?? {}) as Record<string, unknown>
  const errors: string[] = []
  const name = typeof b.product_name === 'string' ? b.product_name.trim() : ''
  if (!name) errors.push('product_name is required')
  if (name.length > 200) errors.push('product_name too long (max 200)')
  const url = sanitizeUrl(b.product_url)
  if (url === false) errors.push('product_url must be a valid http(s) link')
  const image = sanitizeUrl(b.image_url)
  if (image === false || (image && !image.startsWith('https://'))) errors.push('image_url must be a valid https link')
  let price: number | null = null
  if (b.price_eur !== null && b.price_eur !== undefined && b.price_eur !== '') {
    const n = Number(typeof b.price_eur === 'string' ? b.price_eur.trim().replace(',', '.') : b.price_eur)
    if (!Number.isFinite(n) || n < 0 || n > 100000) errors.push('price_eur must be a number between 0 and 100000')
    else price = Math.round(n * 100) / 100
  }
  const note = typeof b.note === 'string' && b.note.trim() ? b.note.trim().slice(0, 500) : null
  const priority = b.priority === 'low' || b.priority === 'medium' || b.priority === 'high' ? b.priority : 'medium'
  return { errors, name, url: url || null, image: image || null, price, note, priority }
}

export function displayNameOf(user: { email?: string; user_metadata?: Record<string, unknown> | null }): string {
  const fn = user.user_metadata?.full_name
  if (typeof fn === 'string' && fn.trim()) return fn.trim().slice(0, 80)
  return user.email?.split('@')[0] || 'Anonymous'
}

export async function requireUser(sc: SupabaseClient) {
  const { data: { user } } = await sc.auth.getUser()
  return user
}

/**
 * supabase-js 2.110 infers `never` for Insert/Update payloads on hand-written
 * Database types (it expects generated `__InternalSupabase` metadata). The
 * service-role client is only used behind server-side ownership checks, so we
 * bind the row shape at read time and escape the payload type at write time.
 */
export function tableClient(admin: ReturnType<typeof import('@/lib/supabase/admin').getAdminClient>, table: string = TABLE) {
  return admin.from(table) as unknown as {
    select(cols?: string): any
    insert(row: Record<string, unknown>): any
    update(row: Record<string, unknown>): any
    upsert(row: Record<string, unknown>, options: { onConflict: string }): any
    delete(): any
  }
}
