const MAX_REPORTS = 5
const sent = new Set<string>()

/** Tells the server about an error in this browser. Never throws; each error is sent once per visit. */
export function reportError(error: unknown) {
  try {
    const message = error instanceof Error ? `${error.name}: ${error.message}` : String(error)
    if (sent.has(message) || sent.size >= MAX_REPORTS) return
    sent.add(message)
    fetch('/api/client-error', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      keepalive: true,
      body: JSON.stringify({
        message: message.slice(0, 300),
        path: window.location.pathname,
        stack: error instanceof Error ? (error.stack ?? '').slice(0, 700) : '',
        installed: window.matchMedia('(display-mode: standalone)').matches,
      }),
    }).catch(() => {})
  } catch {
    // Reporting must never cause a second error.
  }
}
