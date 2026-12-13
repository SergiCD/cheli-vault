/* The rubber band between the two pictures. Its ends slide along the top and
   the bottom edge; the hand holds it anywhere in between, so when one runs
   ahead of the other it bows. All in pixels. */

export interface Band {
  /** Where its two ends are, across. */
  ends: number
  /** Where the hand holds it, across and down. */
  hand: number
  grip: number
  height: number
}

const n = (v: number) => Math.round(v * 100) / 100

/** The band as an SVG path, top to bottom: upright at the ends and at the hand. */
export function bandPath({ ends, hand, grip, height }: Band): string {
  const below = height - grip
  return (
    `M${n(ends)} 0` +
    `C${n(ends)} ${n(grip * 0.45)} ${n(hand)} ${n(grip * 0.4)} ${n(hand)} ${n(grip)}` +
    `C${n(hand)} ${n(grip + below * 0.6)} ${n(ends)} ${n(grip + below * 0.55)} ${n(ends)} ${n(height)}`
  )
}

/** Everything left of the band, as a closed path to cut a picture with. */
export function leftOf(band: Band): string {
  return `${bandPath(band)}L-40 ${n(band.height)}L-40 0Z`
}

/**
 * Where a hand moving at `speed` (px per ms) leaves the band: a throw carries
 * it to the edge it was going to, anything slower leaves it where it is.
 */
export function restAfter(at: number, speed: number, width: number): number {
  if (speed > 0.55) return width
  if (speed < -0.55) return 0
  return Math.min(width, Math.max(0, at))
}
