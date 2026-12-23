// GiftWise Service Worker — PWA offline + push notifications
// Pages always come from the network; only static assets are cached.

// When this file changes, raise the number here and in src/components/providers.tsx (Cloudflare caches this file).
const CACHE_NAME = 'giftwise-v6'

// Critical assets to precache on install
// Never add pages: /login redirects when signed in, and Safari refuses to show a redirected copy.
const PRECACHE = [
  '/manifest.webmanifest',
  '/web-app-manifest-192x192.png',
  '/web-app-manifest-512x512.png'
]

// ── Install ──
self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return Promise.allSettled(
        PRECACHE.map((url) =>
          fetch(url).then((response) => {
            if (response.ok && !response.redirected) {
              return cache.put(url, response)
            }
          }).catch((err) => {
            console.warn(`Failed to precache ${url}:`, err)
          })
        )
      )
    })
  )
  self.skipWaiting()
})

// ── Activate — clean old caches ──
self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k)))
    )
  )
  self.clients.claim()
})

// Shown when a page can't be loaded. Self-contained, so it works without any cached files.
const offlinePage = () => new Response(`<!doctype html><html lang="el"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>GiftWise</title>
<body style="margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;text-align:center;font-family:system-ui,sans-serif;background:#fbfbfa;color:#333">
<div style="padding:24px"><h1 style="font-weight:500">GiftWise</h1>
<p>Δεν υπάρχει σύνδεση στο internet.</p><p style="color:#777">There is no internet connection.</p>
<button onclick="location.reload()" style="margin-top:12px;padding:14px 22px;border:0;border-radius:12px;background:#8a6d45;color:#fff;font-size:16px">Δοκίμασε ξανά · Try again</button></div></body></html>`,
  { status: 200, headers: { 'Content-Type': 'text/html; charset=utf-8' } })

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

// ── Fetch ──
self.addEventListener('fetch', (e) => {
  // Skip non-GET requests
  if (e.request.method !== 'GET') return

  const url = new URL(e.request.url)

  // Skip cross-origin requests (e.g., Supabase, external images) to prevent CORS/caching issues
  if (url.origin !== self.location.origin) return

  // Skip API routes, Chrome extensions, and Next.js router prefetches/data chunks
  if (
    url.pathname.startsWith('/api/') ||
    url.pathname.startsWith('/_next/data/') ||
    url.searchParams.has('_rsc') ||
    url.protocol === 'chrome-extension:'
  ) {
    return
  }

  // Pages come from the network. An iPhone often drops the first request when the app wakes up, so try twice.
  if (e.request.mode === 'navigate') {
    e.respondWith(
      fetch(e.request)
        .catch(() => wait(800).then(() => fetch(e.request)))
        .catch(offlinePage)
    )
    return
  }

  // Only apply cache-first strategy for local static assets
  const isStaticAsset =
    url.pathname.startsWith('/_next/static/') ||
    url.pathname.match(/\.(js|css|png|jpg|jpeg|gif|webp|svg|ico|woff2|webmanifest)$/)

  if (isStaticAsset) {
    e.respondWith(
      caches.match(e.request).then((cached) =>
        cached || fetch(e.request).then((response) => {
          if (response.ok && !response.redirected) {
            const clone = response.clone()
            caches.open(CACHE_NAME).then((cache) => cache.put(e.request, clone))
          }
          return response
        })
      )
    )
    return
  }

  // Let all other dynamic/page requests fall through to the network
})

// ── Push notifications ──
self.addEventListener('push', (event) => {
  // iPhones cancel notifications for an app that receives a push without showing anything.
  let data = { title: 'GiftWise', body: '' }
  try { data = event.data?.json() ?? data } catch { /* not JSON: show the default */ }
  event.waitUntil(
    self.registration.showNotification(data.title, {
      body: data.body,
      icon: '/web-app-manifest-192x192.png',
      badge: '/web-app-manifest-192x192.png',
      vibrate: [100, 50, 100],
      data: { url: data.url || '/' },
      tag: data.tag || 'giftwise',
    })
  )
})

// ── Notification click ──
self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  const target = new URL(event.notification.data?.url || '/', self.location.origin)
  const url = target.origin === self.location.origin ? target.href : self.location.origin
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((open) => {
      const same = open.find((c) => c.url === url)
      return same ? same.focus() : self.clients.openWindow(url)
    })
  )
})
