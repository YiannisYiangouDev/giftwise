import type { RealtimeChannel, SupabaseClient } from '@supabase/supabase-js'

/**
 * Opens a live channel without letting a failed socket break the page.
 *
 * Safari throws straight away when it can't open a WebSocket (blocked by policy,
 * offline, private relay...). Inside an effect that error would replace the whole
 * page with the error screen. Live updates are an extra: the page works without.
 *
 * Returns the cleanup function for the effect.
 */
export function openLiveChannel(
  supabase: SupabaseClient,
  build: () => RealtimeChannel
): () => void {
  let channel: RealtimeChannel | null = null
  try {
    channel = build()
    channel.subscribe()
  } catch (error) {
    console.warn('Live updates are unavailable', error)
  }

  return () => {
    if (!channel) return
    try {
      supabase.removeChannel(channel).catch(() => {})
    } catch {
      // The socket never opened, so there is nothing to close.
    }
  }
}
