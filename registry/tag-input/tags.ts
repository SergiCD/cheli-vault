// The rules behind the tag input: how a typed word becomes a tag, how a
// pasted list splits, and the spring the tags move on, sampled into frames.

/** Longest tag, in characters. */
export const LONGEST = 24

/** Cleans a typed word into a tag: no outer spaces, one space inside, not too long. */
export function clean(text: string): string {
  return text.replace(/\s+/g, ' ').trim().slice(0, LONGEST).trim()
}

/** Where a tag with the same words already is, ignoring case and accents; -1 if nowhere. */
export function twinOf(tags: readonly string[], text: string): number {
  const key = fold(text)
  return tags.findIndex((tag) => fold(tag) === key)
}

const fold = (text: string) =>
  clean(text)
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()

/** Splits pasted text into tags at commas, semicolons and line breaks, dropping empties and repeats. */
export function split(text: string): string[] {
  const out: string[] = []
  for (const part of text.split(/[,;\n]/)) {
    const tag = clean(part)
    if (tag && twinOf(out, tag) === -1) out.push(tag)
  }
  return out
}

/**
 * The path of a spring let go at `from` towards `to`, one value per frame at
 * 60 fps, until it rests. Fed to the Web Animations API, it moves like the
 * spring without running a loop.
 */
export function springPath(from: number, to: number, stiff: number, drag: number, kick = 0): number[] {
  const dt = 1 / 240
  let at = from
  let speed = kick
  const path = [from]
  for (let step = 1; step < 240 * 3; step++) {
    speed += ((to - at) * stiff - speed * drag) * dt
    at += speed * dt
    if (step % 4 === 0) path.push(at)
    if (Math.abs(to - at) < 0.001 && Math.abs(speed) < 0.01) break
  }
  path.push(to)
  return path
}

/** A shake that dies out: sideways offsets in pixels, one per frame. */
export function shakePath(width: number): number[] {
  return springPath(0, 0, 900, 14, width * 60)
}
