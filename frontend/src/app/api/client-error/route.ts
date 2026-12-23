import { NextResponse, type NextRequest } from 'next/server'
import { createClient } from '@/lib/supabase/server'

const MAX_BODY = 4000

// One line, no control characters, nothing that looks like a token or an email.
function clean(value: unknown, max: number): string {
  if (typeof value !== 'string') return ''
  return value
    .replace(/[\u0000-\u001f\u007f-\u009f\u2028\u2029]+/g, ' ')
    .replace(/[^\s@]+@[^\s@]+/g, '[email]')
    .replace(/([?&#][^=\s&]*=)[^&\s)]*/g, '$1[hidden]')
    .replace(/eyJ[\w.-]+/g, '[token]')
    .replace(/\/s\/[^/\s?#:]+/g, '/s/[hidden]')
    .slice(0, max)
}

/** Writes errors from members' browsers to the app log, so phone-only problems can be found. */
export async function POST(request: NextRequest) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const raw = await request.text()
  if (raw.length > MAX_BODY) return NextResponse.json({ error: 'Too large' }, { status: 413 })

  let body: Record<string, unknown>
  try {
    const parsed: unknown = JSON.parse(raw)
    if (!parsed || typeof parsed !== 'object') throw new Error('not an object')
    body = parsed as Record<string, unknown>
  } catch {
    return NextResponse.json({ error: 'Invalid request' }, { status: 400 })
  }

  console.error('[client-error]', JSON.stringify({
    message: clean(body.message, 300),
    path: clean(body.path, 120),
    stack: clean(body.stack, 700),
    installed: body.installed === true,
    browser: clean(request.headers.get('user-agent'), 200),
  }))
  return new NextResponse(null, { status: 204 })
}
