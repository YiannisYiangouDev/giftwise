import { after, NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { getAdminClient } from '@/lib/supabase/admin'
import { displayNameOf, tableClient } from '@/lib/christmas26'
import { sendPushToChristmasGroup } from '@/lib/push-helper'

export const dynamic = 'force-dynamic'

interface XmasMessage {
  id: string
  user_id: string
  author_name: string
  body: string
  created_at: string
}

const MSG_TABLE = 'christmas_2026_messages'

/** Everyone (logged in) reads the board. */
export async function GET() {
  const sc = await createClient()
  const { data: { user } } = await sc.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const { data, error } = await tableClient(getAdminClient(), MSG_TABLE).select('*').order('created_at', { ascending: true }).limit(200)
  if (error) return NextResponse.json({ error: 'Database error' }, { status: 500 })
  return NextResponse.json({ messages: (data ?? []) as XmasMessage[] })
}

/** Post to the board. */
export async function POST(req: NextRequest) {
  const sc = await createClient()
  const { data: { user } } = await sc.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const body = (await req.json().catch(() => ({}))) as { body?: unknown }
  const text = typeof body.body === 'string' ? body.body.trim() : ''
  if (!text || text.length > 500)
    return NextResponse.json({ error: 'Message must be 1-500 characters' }, { status: 400 })
  const { data, error } = await tableClient(getAdminClient(), MSG_TABLE)
    .insert({ user_id: user.id, author_name: displayNameOf(user), body: text })
    .select('*')
    .single()
  if (error) return NextResponse.json({ error: 'Insert failed' }, { status: 500 })
  // After the reply, so posting never waits for the push services.
  after(() => sendPushToChristmasGroup(user.id, {
    title: '🎄 Χριστούγεννα 2026',
    body: `${displayNameOf(user)}: ${text.length > 140 ? `${text.slice(0, 139)}…` : text}`,
    url: '/christmas-2026',
    tag: `board-${(data as XmasMessage).id}`,
  }))
  return NextResponse.json({ message: data }, { status: 201 })
}