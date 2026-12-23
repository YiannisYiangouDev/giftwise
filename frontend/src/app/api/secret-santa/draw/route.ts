import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { getAdminClient } from '@/lib/supabase/admin'
import type { SupabaseClient } from '@supabase/supabase-js'
import { drawNames } from '@/lib/santa-draw'

/** Draws the names on the server. The reply never says who got whom. */
export async function POST(req: NextRequest) {
  const { data: { user } } = await (await createClient()).auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const groupId = (await req.json().catch(() => null))?.groupId
  if (typeof groupId !== 'string' || !/^[0-9a-f-]{36}$/i.test(groupId)) {
    return NextResponse.json({ error: 'Group ID is required' }, { status: 400 })
  }

  const admin = getAdminClient() as unknown as SupabaseClient
  const { data: group } = await admin.from('secret_santa_groups').select('creator_id, is_drawn').eq('id', groupId).maybeSingle()
  if (!group || group.creator_id !== user.id) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  if (group.is_drawn) return NextResponse.json({ error: 'Already drawn' }, { status: 409 })

  const [people, exclusions] = await Promise.all([
    admin.from('secret_santa_participants').select('user_id').eq('group_id', groupId),
    admin.from('santa_draw_exclusions').select('user_id_a, user_id_b').eq('group_id', groupId),
  ])
  if (people.error || exclusions.error) return NextResponse.json({ error: 'Could not load the group' }, { status: 500 })

  const matches = drawNames(
    [...new Set(people.data.map(p => p.user_id as string))],
    exclusions.data.map(e => [e.user_id_a, e.user_id_b] as [string, string]),
  )
  if (!matches) return NextResponse.json({ error: 'No valid match' }, { status: 422 })

  // Claim the draw first, so two clicks can't mix two different draws.
  const { data: claimed, error: claimError } = await admin.from('secret_santa_groups')
    .update({ is_drawn: true }).eq('id', groupId).eq('is_drawn', false).select('id')
  if (claimError) return NextResponse.json({ error: 'Could not save the draw' }, { status: 500 })
  if (!claimed.length) return NextResponse.json({ error: 'Already drawn' }, { status: 409 })

  const saved = await Promise.all([...matches].map(([giver, receiver]) =>
    admin.from('secret_santa_participants').update({ assigned_to_user_id: receiver }).eq('group_id', groupId).eq('user_id', giver)))
  if (saved.some(r => r.error)) {
    await admin.from('secret_santa_groups').update({ is_drawn: false }).eq('id', groupId)
    return NextResponse.json({ error: 'Could not save the draw' }, { status: 500 })
  }
  return NextResponse.json({ success: true })
}
