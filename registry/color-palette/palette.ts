/** A colour in OKLCH: lightness 0 to 1, chroma 0 to about 0.37, hue in degrees. */
export interface Colour {
  l: number
  c: number
  h: number
}

export const SCHEMES = ['Análogos', 'Complementarios', 'Tríada', 'Monocromo'] as const
export type Scheme = (typeof SCHEMES)[number]

/** How far each hue of a scheme turns from the base one, in degrees. */
const TURNS: Record<Scheme, readonly number[]> = {
  Análogos: [-36, -18, 0, 18, 36],
  Complementarios: [0, 12, 180, 192, -12],
  Tríada: [0, 120, 240, 10, 130],
  Monocromo: [0, 0, 0, 0, 0],
}

/** OKLCH to sRGB, each 0 to 1, with no clipping (out of gamut goes past 0 or 1). */
export function toRgb({ l, c, h }: Colour) {
  const a = c * Math.cos((h * Math.PI) / 180)
  const b = c * Math.sin((h * Math.PI) / 180)
  const l1 = (l + 0.3963377774 * a + 0.2158037573 * b) ** 3
  const m1 = (l - 0.1055613458 * a - 0.0638541728 * b) ** 3
  const s1 = (l - 0.0894841775 * a - 1.291485548 * b) ** 3
  const linear = [
    4.0767416621 * l1 - 3.3077115913 * m1 + 0.2309699292 * s1,
    -1.2684380046 * l1 + 2.6097574011 * m1 - 0.3413193965 * s1,
    -0.0041960863 * l1 - 0.7034186147 * m1 + 1.707614701 * s1,
  ]
  return linear.map((v) => (v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055))
}

const inGamut = (colour: Colour) => toRgb(colour).every((v) => v >= -0.0005 && v <= 1.0005)

/** The same colour with as much of its chroma as sRGB can show. */
export function fit(colour: Colour): Colour {
  let c = colour.c
  while (c > 0 && !inGamut({ ...colour, c })) c -= 0.004
  return { ...colour, c: Math.max(0, c) }
}

export function hex(colour: Colour) {
  return `#${toRgb(colour)
    .map((v) =>
      Math.round(Math.max(0, Math.min(1, v)) * 255)
        .toString(16)
        .padStart(2, '0'),
    )
    .join('')
    .toUpperCase()}`
}

/** WCAG relative luminance, 0 to 1. */
export function luminance(colour: Colour) {
  const [r, g, b] = toRgb(colour).map((v) => {
    const x = Math.max(0, Math.min(1, v))
    return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

/** WCAG contrast between two colours, 1 to 21. */
export function contrast(a: Colour, b: Colour) {
  const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p)
  return (x + 0.05) / (y + 0.05)
}

/** The best contrast in a palette: its darkest colour against its lightest. */
export function spread(colours: readonly Colour[]) {
  const sorted = [...colours].sort((a, b) => luminance(a) - luminance(b))
  return contrast(sorted[0], sorted[sorted.length - 1])
}

/** Whether the words on a colour should be dark. */
export const darkText = (colour: Colour) => luminance(colour) > 0.24

/**
 * A new palette: random, but in one scheme and with measured contrast. Kept
 * colours stay where they are, and the first kept one sets the base hue.
 * Tries until the darkest and lightest colours reach `least` contrast and no
 * two colours are too alike.
 */
export function generate(
  kept: readonly (Colour | null)[],
  { scheme, least = 4.5, random = Math.random }: { scheme?: Scheme; least?: number; random?: () => number } = {},
) {
  const pick = scheme ?? SCHEMES[Math.floor(random() * SCHEMES.length)]
  const anchor = kept.find((colour) => colour !== null)
  let best: { colours: Colour[]; score: number } | null = null
  for (let attempt = 0; attempt < 60; attempt++) {
    const base = anchor ? anchor.h : random() * 360
    // a ladder of lightness from dark to light, dealt in a random order
    const ladder = [0.24, 0.42, 0.6, 0.78, 0.94].map((l) => l + (random() - 0.5) * 0.08)
    const order = ladder.map((l) => ({ l, key: random() })).sort((a, b) => a.key - b.key)
    const colours = kept.map((colour, i) => {
      if (colour) return colour
      const { l } = order[i % order.length]
      // strong colour in the middle, calmer near black and white
      const c = (0.05 + random() * 0.12) * (1 - Math.abs(l - 0.6) * 1.1)
      return fit({ l, c, h: (base + TURNS[pick][i % 5] + (random() - 0.5) * 10 + 360) % 360 })
    })
    const apart = colours.every((a, i) =>
      colours.every((b, j) => i >= j || Math.abs(a.l - b.l) + Math.abs(a.c - b.c) * 2 > 0.07),
    )
    const score = spread(colours)
    if (apart && score >= least) return { colours, scheme: pick }
    if (!best || score > best.score) best = { colours, score }
  }
  return { colours: best!.colours, scheme: pick }
}

/** A small seeded random, so tests and the first palette repeat. */
export function seeded(seed: number) {
  let roll = seed
  return () => {
    roll = (roll * 16807) % 2147483647
    return roll / 2147483647
  }
}
