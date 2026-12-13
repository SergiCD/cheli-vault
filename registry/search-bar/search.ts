export interface SearchItem {
  label: string
  /** What it is, in a word: `Nota`, `Carpeta`… */
  kind?: string
}

export interface Found extends SearchItem {
  id: number
  /** Where the match starts and ends in the label. */
  from: number
  to: number
}

/** Lower case and no accents, one character for each in the original. */
const plain = (text: string) =>
  [...text].map((c) => c.normalize('NFD').replace(/\p{M}/gu, '')[0]?.toLowerCase() ?? c).join('')

/** The items that match, the ones where a word starts that way first. Nothing typed, the first ones. */
export function search(items: readonly SearchItem[], query: string, most: number): Found[] {
  const wanted = plain(query.trim())
  const rankOf = new Map<number, number>()
  const found = items.map((item, id) => {
    const label = plain(item.label)
    const word = label.startsWith(wanted) ? 0 : label.indexOf(` ${wanted}`) + 1 || -1
    const from = word >= 0 ? word : label.indexOf(wanted)
    rankOf.set(id, word === 0 ? 0 : word > 0 ? 1 : 2)
    return { ...item, id, from, to: from + wanted.length }
  })
  return found
    .filter((item) => item.from >= 0)
    .sort((a, b) => rankOf.get(a.id)! - rankOf.get(b.id)! || a.id - b.id)
    .slice(0, most)
}

/** The round button, and the bar's height. */
export const ROUND = 56
/** Where the lens sits, and where the text starts. */
export const LENS = { x: 26, y: 26, r: 7.5 }
export const TEXT = 54

/**
 * The magnifier's handle on its way to being the text cursor: at 0 it hangs
 * from the lens, at 1 it stands straight where the text starts. It swings
 * below on the way.
 */
export function handleAt(p: number, caret = TEXT) {
  const mix = (a: number, b: number) => a + (b - a) * p
  const dip = Math.sin(Math.max(0, Math.min(1, p)) * Math.PI) * 5
  return { x1: mix(31.6, caret), y1: mix(31.6, 19) + dip, x2: mix(37.5, caret), y2: mix(37.5, 37) + dip }
}

export interface Spring {
  at: number
  speed: number
}

/** Move a spring towards its goal; true while it still has way to go. */
export function pull(s: Spring, goal: number, stiff: number, drag: number, dt: number, rest = 0.001) {
  s.speed += ((goal - s.at) * stiff - s.speed * drag) * dt
  s.at += s.speed * dt
  if (Math.abs(goal - s.at) > rest || Math.abs(s.speed) > rest * 10) return true
  s.at = goal
  s.speed = 0
  return false
}
