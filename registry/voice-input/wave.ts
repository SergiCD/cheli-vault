// The sound side of the voice input: a stand-in voice for the demo, the level
// of a real microphone, the clock, and how a recording shrinks into a note.

/** Drag this far to the left, in pixels, and letting go cancels the recording. */
export const CANCEL = 110

/** How often a new bar is added while recording, in milliseconds. */
export const SAMPLE_MS = 70

/**
 * A stand-in voice, 0 to 1, at `t` seconds: syllables that rise and fall,
 * phrases with short pauses between them, and a little grain. The same `t`
 * always gives the same level.
 */
export function fakeLevel(t: number): number {
  const syllable = Math.abs(Math.sin(t * Math.PI * 3.1)) ** 0.6
  const phrase = Math.sin(t * 0.9 + 0.4) > -0.55 ? 1 : 0.08
  const swell = 0.55 + 0.45 * Math.sin(t * 1.7)
  const grain = 0.12 * Math.sin(t * 91.3) * Math.sin(t * 17.7)
  return clamp(syllable * swell * phrase + grain * phrase, 0.04, 1)
}

/** The level of one buffer from an analyser (time domain, centred on 128), 0 to 1. */
export function level(samples: ArrayLike<number>): number {
  if (samples.length === 0) return 0
  let sum = 0
  for (let i = 0; i < samples.length; i++) {
    const v = (samples[i] - 128) / 128
    sum += v * v
  }
  return clamp(Math.sqrt(sum / samples.length) * 3.2, 0.04, 1)
}

/** Seconds as the clock shows them: 0:07, 1:12. */
export function clock(seconds: number): string {
  const whole = Math.max(0, Math.floor(seconds))
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, '0')}`
}

/** Shrinks a recording's levels into `count` bars, each the loudest moment of its stretch. */
export function squeeze(levels: readonly number[], count: number): number[] {
  if (levels.length === 0) return Array.from({ length: count }, () => 0.04)
  return Array.from({ length: count }, (_, i) => {
    const from = Math.floor((i * levels.length) / count)
    const to = Math.max(from + 1, Math.floor(((i + 1) * levels.length) / count))
    return Math.max(...levels.slice(from, to))
  })
}

/** How far along a cancelling drag is, 0 to 1, from how far left the finger went. */
export function cancelling(dx: number): number {
  return clamp(-dx / CANCEL, 0, 1)
}

/** Past this far left, the drag gives like rubber: the finger moves more than the strip. */
export function rubber(dx: number): number {
  if (dx >= 0) return 0
  const far = -dx
  return -(far < CANCEL ? far : CANCEL + (far - CANCEL) * 0.35)
}

const clamp = (v: number, low: number, high: number) => Math.min(high, Math.max(low, v))
