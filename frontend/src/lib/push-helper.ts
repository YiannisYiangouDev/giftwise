import webpush from 'web-push'
import { inChristmasGroup } from '@/lib/christmas-group'
import { tableClient } from '@/lib/christmas26'
import { getAdminClient } from '@/lib/supabase/admin'
import { parseSubscription } from '@/lib/push-endpoint'

const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY
const privateKey = process.env.VAPID_PRIVATE_KEY
// Push services want a way to reach the sender; Apple refuses made-up ones.
const subject = process.env.VAPID_SUBJECT || 'https://giftwise.shillopelloi.com'

if (publicKey && privateKey) {
  webpush.setVapidDetails(subject, publicKey, privateKey)
}

export interface PushPayload {
  title: string
  body: string
  url?: string
  tag?: string
}

interface SubscriptionRow { id: string; subscription: unknown }

async function send(rows: SubscriptionRow[], payload: PushPayload): Promise<number> {
  const body = JSON.stringify(payload)
  const results = await Promise.all(rows.map(async (row) => {
    const subscription = parseSubscription(row.subscription)
    if (!subscription) return false
    try {
      await webpush.sendNotification(subscription, body, { TTL: 24 * 60 * 60, timeout: 10_000 })
      return true
    } catch (err) {
      const status = (err as { statusCode?: number }).statusCode
      if (status === 404 || status === 410) {
        // The phone removed the app or turned notifications off.
        await tableClient(getAdminClient(), 'push_subscriptions').delete().eq('id', row.id)
      } else {
        console.error('[push] not delivered:', status ?? (err as Error).message)
      }
      return false
    }
  }))
  return results.filter(Boolean).length
}

/** Sends to every device of one person. Never throws; returns how many devices accepted it. */
export async function sendPushToUser(userId: string, payload: PushPayload): Promise<number> {
  if (!publicKey || !privateKey) return 0
  try {
    const { data } = await tableClient(getAdminClient(), 'push_subscriptions').select('id, subscription').eq('user_id', userId)
    return await send((data ?? []) as SubscriptionRow[], payload)
  } catch (err) {
    console.error('[push] failed:', (err as Error).message)
    return 0
  }
}

/** Sends to the Christmas group, except the person who did something. Never throws. */
export async function sendPushToChristmasGroup(exceptUserId: string, payload: PushPayload): Promise<number> {
  if (!publicKey || !privateKey) return 0
  try {
    const admin = getAdminClient()
    const [{ data }, users] = await Promise.all([
      tableClient(admin, 'push_subscriptions').select('id, user_id, subscription').neq('user_id', exceptUserId),
      admin.auth.admin.listUsers({ page: 1, perPage: 1000 }),
    ])
    if (users.error) throw users.error
    const group = new Set(users.data.users.filter(inChristmasGroup).map(u => u.id))
    return await send(((data ?? []) as (SubscriptionRow & { user_id: string })[]).filter(r => group.has(r.user_id)), payload)
  } catch (err) {
    console.error('[push] failed:', (err as Error).message)
    return 0
  }
}
