import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { sendPushToUser } from '@/lib/push-helper'

/** Sends a real notification to the caller's own devices. */
export async function POST() {
  const { data: { user } } = await (await createClient()).auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const devices = await sendPushToUser(user.id, {
    title: '🎁 GiftWise',
    body: 'Οι ειδοποιήσεις λειτουργούν! · Notifications are working!',
    url: '/settings',
    tag: 'test-push',
  })
  return NextResponse.json({ devices }, { status: devices ? 200 : 502 })
}
