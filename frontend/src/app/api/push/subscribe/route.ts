import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { getAdminClient } from '@/lib/supabase/admin'
import { tableClient } from '@/lib/christmas26'
import { parseSubscription } from '@/lib/push-endpoint'

/** Registers this device for the person who is logged in. */
export async function POST(req: NextRequest) {
  const { data: { user } } = await (await createClient()).auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const body = (await req.json().catch(() => null)) as { subscription?: unknown } | null
  const subscription = parseSubscription(body?.subscription)
  if (!subscription) return NextResponse.json({ error: 'Invalid subscription' }, { status: 400 })

  // Service role: on a shared phone the device may still be registered to the previous person.
  const { error } = await tableClient(getAdminClient(), 'push_subscriptions')
    .upsert({ user_id: user.id, endpoint: subscription.endpoint, subscription }, { onConflict: 'endpoint' })
  if (error) return NextResponse.json({ error: 'Could not save' }, { status: 500 })
  return NextResponse.json({ success: true })
}

export async function DELETE(req: NextRequest) {
  const { data: { user } } = await (await createClient()).auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const body = (await req.json().catch(() => null)) as { endpoint?: unknown } | null
  if (typeof body?.endpoint !== 'string') return NextResponse.json({ error: 'Missing endpoint' }, { status: 400 })

  const { error } = await tableClient(getAdminClient(), 'push_subscriptions')
    .delete().eq('user_id', user.id).eq('endpoint', body.endpoint)
  if (error) return NextResponse.json({ error: 'Could not remove' }, { status: 500 })
  return NextResponse.json({ success: true })
}
