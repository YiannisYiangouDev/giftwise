import { randomInt } from 'node:crypto'

/** Random matches (giver -> receiver) that respect the blocked pairs, or null if none was found. */
export function drawNames(ids: string[], blocked: [string, string][]): Map<string, string> | null {
  if (ids.length < 2) return null
  const isBlocked = (a: string, b: string) =>
    a === b || blocked.some(([x, y]) => (x === a && y === b) || (x === b && y === a))
  const receivers = [...ids]

  for (let attempt = 0; attempt < 5000; attempt++) {
    for (let i = receivers.length - 1; i > 0; i--) {
      const j = randomInt(i + 1);
      [receivers[i], receivers[j]] = [receivers[j], receivers[i]]
    }
    if (ids.every((giver, i) => !isBlocked(giver, receivers[i]))) {
      return new Map(ids.map((giver, i) => [giver, receivers[i]]))
    }
  }
  return null
}
