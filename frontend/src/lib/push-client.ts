const PUBLIC_KEY = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY
const OFF_KEY = 'giftwise_push_off'

/** False in Safari on an iPhone until the app is installed on the home screen. */
export function pushSupported(): boolean {
  return !!PUBLIC_KEY && typeof window !== 'undefined' &&
    'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window
}

function keyBytes(): Uint8Array<ArrayBuffer> {
  const base64 = PUBLIC_KEY!.replace(/-/g, '+').replace(/_/g, '/')
  const raw = window.atob(base64 + '='.repeat((4 - (base64.length % 4)) % 4))
  const bytes = new Uint8Array(new ArrayBuffer(raw.length))
  for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i)
  return bytes
}

async function register(): Promise<void> {
  const reg = await navigator.serviceWorker.ready
  const key = keyBytes()
  let sub = await reg.pushManager.getSubscription()
  const current = sub?.options.applicationServerKey
  if (sub && current && new Uint8Array(current).join() !== key.join()) {
    // Made with an older key: messages signed with ours would be refused.
    await sub.unsubscribe()
    sub = null
  }
  sub ??= await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key })
  const res = await fetch('/api/push/subscribe', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ subscription: sub.toJSON() }),
  })
  if (!res.ok) throw new Error('Could not save this device')
}

/** Call straight from a tap: iPhones only show the permission question then. */
export async function enablePush(): Promise<'on' | 'denied'> {
  if (await Notification.requestPermission() !== 'granted') return 'denied'
  await register()
  localStorage.removeItem(OFF_KEY)
  return 'on'
}

/** `remember` keeps notifications off on this device until they are turned on again. */
export async function disablePush(remember: boolean): Promise<void> {
  if (!pushSupported()) return
  if (remember) localStorage.setItem(OFF_KEY, '1')
  const reg = await navigator.serviceWorker.getRegistration()
  const sub = await reg?.pushManager.getSubscription()
  if (!sub) return
  await fetch('/api/push/subscribe', {
    method: 'DELETE',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ endpoint: sub.endpoint }),
  })
  await sub.unsubscribe()
}

/** The person switched notifications off here on purpose, so don't keep asking. */
export function pushTurnedOff(): boolean {
  return !!localStorage.getItem(OFF_KEY)
}

export function pushIsOn(): boolean {
  return pushSupported() && Notification.permission === 'granted' && !localStorage.getItem(OFF_KEY)
}

/** Keeps an allowed device registered, and to the person who is logged in now. */
export async function refreshPush(): Promise<void> {
  if (pushIsOn()) await register()
}
