// What the ghost offers: the rest of a known address that starts with what
// you typed, and once there is an "@", the rest of a common domain.

export const CONTACTS = [
  'yolanda@cheli.studio',
  'sara.molina@gmail.com',
  'samuel.ortiz@estudio.es',
  'sergi@cheli.studio',
]

export const DOMAINS = ['gmail.com', 'hotmail.com', 'outlook.com', 'icloud.com', 'yahoo.es']

/**
 * Every ending that would complete `typed`, best first: known addresses,
 * then domains after the "@". Only endings, never the whole word; never
 * empty, and never twice.
 */
export function endings(typed: string, contacts = CONTACTS, domains = DOMAINS): string[] {
  if (!typed.trim()) return []
  const lower = typed.toLowerCase()
  const out = contacts.filter((c) => c.toLowerCase().startsWith(lower)).map((c) => c.slice(typed.length))
  const at = typed.lastIndexOf('@')
  if (at > 0) {
    const part = lower.slice(at + 1)
    for (const domain of domains) if (domain.startsWith(part)) out.push(domain.slice(part.length))
  }
  return [...new Set(out)].filter(Boolean)
}

/** The next ending after `index` in either direction, going round. */
export function cycle(index: number, count: number, step: 1 | -1): number {
  if (count === 0) return 0
  return (index + step + count) % count
}

/**
 * Whether the ghost you see still fits after typing: the old ending began
 * with what was just added, so the new one simply lost its first letters.
 */
export function eats(before: string, after: string, ending: string): boolean {
  if (!after.startsWith(before) || after.length <= before.length) return false
  return ending.startsWith(after.slice(before.length))
}
