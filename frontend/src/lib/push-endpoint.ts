// The server sends requests to the address a phone registers, so only real push services are allowed.
const PUSH_HOSTS = [
  'fcm.googleapis.com',
  'updates.push.services.mozilla.com',
  '.push.apple.com',
  '.notify.windows.com',
]

export interface PushKeys { endpoint: string; keys: { p256dh: string; auth: string } }

export function parseSubscription(value: unknown): PushKeys | null {
  const sub = value as Partial<PushKeys> | null
  const p256dh = sub?.keys?.p256dh
  const auth = sub?.keys?.auth
  if (typeof sub?.endpoint !== 'string' || sub.endpoint.length > 1000) return null
  if (typeof p256dh !== 'string' || typeof auth !== 'string' || p256dh.length > 200 || auth.length > 100) return null
  try {
    const url = new URL(sub.endpoint)
    const known = PUSH_HOSTS.some(h => h.startsWith('.') ? url.hostname.endsWith(h) : url.hostname === h)
    if (url.protocol !== 'https:' || url.port || url.username || !known) return null
  } catch {
    return null
  }
  return { endpoint: sub.endpoint, keys: { p256dh, auth } }
}
