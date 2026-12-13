/* The arithmetic of a counter made of drums, one per decimal place. A drum's
   position counts every digit it has gone past, so 1 284 is 1284 turns of a
   digit for the units, 128 for the tens, 12 for the hundreds… and it can roll
   straight from 9 to 0 without rewinding. */

/** Where the drum of `place` (0 for units) stands to show `value`. */
export const standAt = (value: number, place: number) => Math.floor(value / 10 ** place)

/** How many drums it takes to write `value`. */
export const drumsFor = (value: number) => String(Math.max(0, Math.trunc(value))).length

/**
 * Brings a far away drum closer without changing the digit it shows, so a
 * jump of thousands spins for a moment instead of for a minute.
 */
export function shorten(at: number, goal: number, most = 14): number {
  const away = goal - at
  if (Math.abs(away) <= most) return at
  return at + Math.trunc((away - Math.sign(away) * most) / 10) * 10
}

/** How long to wait before the next step of a held button, in ms. */
export const holdPace = (steps: number) => (steps === 0 ? 380 : Math.max(38, 150 * 0.9 ** steps))
