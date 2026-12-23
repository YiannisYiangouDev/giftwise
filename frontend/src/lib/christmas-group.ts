/** Everyone is in the Christmas group unless an admin takes them out. Only the server can write app_metadata. */
export function inChristmasGroup(user: { app_metadata?: Record<string, unknown> } | null | undefined): boolean {
  return user?.app_metadata?.christmas_2026 !== false
}
