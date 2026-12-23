import { createServerClient, type CookieOptions } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'
import { inChristmasGroup } from '@/lib/christmas-group'

// Simple in-memory rate limiter (per-IP, sliding window)
const rateMap = new Map<string, number[]>()
const RATE_WINDOW_MS = 60_000   // 1 minute
const RATE_MAX = 600             // a whole family can share one IP, and each page makes several requests
const AUTH_RATE_MAX = 10         // account deletion; counted separately from normal browsing

function isRateLimited(ip: string, isAuth: boolean): boolean {
  const now = Date.now()
  const timestamps = rateMap.get(ip) ?? []
  
  // Filter out timestamps outside the active window
  const windowed = timestamps.filter(t => now - t < RATE_WINDOW_MS)
  
  // Lazy cleanup of the map to prevent memory leaks in long-running processes
  if (rateMap.size > 5000) {
    for (const [key, ts] of rateMap.entries()) {
      const active = ts.filter(t => now - t < RATE_WINDOW_MS)
      if (active.length === 0) {
        rateMap.delete(key)
      } else {
        rateMap.set(key, active)
      }
    }
  }

  rateMap.set(ip, windowed)
  const max = isAuth ? AUTH_RATE_MAX : RATE_MAX
  return windowed.length >= max
}

function trackRequest(ip: string) {
  const timestamps = rateMap.get(ip) ?? []
  timestamps.push(Date.now())
  rateMap.set(ip, timestamps)
}

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl

  // Skip static assets, favicon, public wishlists, etc.
  if (
    pathname.startsWith('/_next/') ||
    pathname.startsWith('/favicon.ico') ||
    pathname.startsWith('/s/') ||
    pathname.match(/\.(svg|png|jpg|jpeg|gif|webp)$/)
  ) {
    return NextResponse.next()
  }

  // Validate host header to prevent DNS rebinding in production
  const host = request.headers.get('host') || ''
  const allowedHosts = ['localhost', '127.0.0.1', '104.168.64.186', 'giftwise.shillopelloi.com', 'app.shillopelloi.com', 'shillopelloi.com']
  if (process.env.NEXT_PUBLIC_APP_URL) {
    try {
      const publicUrl = new URL(process.env.NEXT_PUBLIC_APP_URL)
      allowedHosts.push(publicUrl.hostname)
    } catch {}
  }
  
  if (process.env.NODE_ENV === 'production' && !allowedHosts.some(h => host.includes(h))) {
    return new NextResponse('Invalid host', { status: 400 })
  }

  // Rate limit check
  const ip = request.headers.get('cf-connecting-ip')?.trim() ?? request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ?? 'unknown'
  // Passwords are checked by Supabase, which has its own limits, so /login is an ordinary page here.
  const isAuthRoute = pathname.startsWith('/api/account')
  const rateKey = isAuthRoute ? `account:${ip}` : ip

  if (isRateLimited(rateKey, isAuthRoute)) {
    return new NextResponse('Too many requests. Please try again later.', { status: 429 })
  }
  trackRequest(rateKey)

  let supabaseResponse = NextResponse.next({ request })

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() { return request.cookies.getAll() },
        setAll(cookiesToSet: { name: string; value: string; options: CookieOptions }[]) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value))
          supabaseResponse = NextResponse.next({ request })
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          )
        },
      },
    }
  )

  const { data: { user } } = await supabase.auth.getUser()

  const protectedPaths = ['/', '/recipients', '/wishlists', '/tracker', '/secret-santa', '/admin', '/settings', '/profile', '/analytics', '/calendar', '/history', '/savings', '/api/account', '/christmas-2026', '/api/christmas-2026']
  const isProtected = protectedPaths.some(p => 
    p === '/' ? pathname === '/' : pathname.startsWith(p)
  )

  if (!user && isProtected) {
    return NextResponse.redirect(new URL('/login', request.url))
  }

  // Invited members must replace their temporary password before using anything else.
  // app_metadata can only be written with the service role, so users cannot clear it themselves.
  if (user?.app_metadata?.must_change_password === true) {
    if (pathname.startsWith('/api/')) {
      if (pathname !== '/api/christmas-2026/password-change') {
        return NextResponse.json({ error: 'Password change required' }, { status: 403 })
      }
    } else if (pathname !== '/christmas-2026' && !pathname.includes('.')) {
      return NextResponse.redirect(new URL('/christmas-2026', request.url))
    }
  }

  // Someone an admin took out of the Christmas group can't open or use any of it.
  // (With a temporary password they still need the page above to choose their own.)
  if (user && user.app_metadata?.must_change_password !== true && !inChristmasGroup(user)) {
    if (pathname.startsWith('/api/christmas-2026')) {
      return NextResponse.json({ error: 'Not in the Christmas group' }, { status: 403 })
    }
    if (pathname.startsWith('/christmas-2026')) return NextResponse.redirect(new URL('/', request.url))
  }

  if (user && pathname === '/login') {
    return NextResponse.redirect(new URL('/', request.url))
  }

  return supabaseResponse
}
