import { describe, expect, it } from 'vitest'
import tokens from './tokens.css?raw'

const files = import.meta.glob<string>(['./*/*.css', './*/*.tsx'], { query: '?raw', import: 'default', eager: true })

/** Each colour as [light, dark]. */
const colours = Object.fromEntries(
  [...tokens.matchAll(/--cv-([\w-]+): light-dark\((#\w{6}), (#\w{6})\)/g)].map(([, name, ...pair]) => [name, pair]),
)

const light = (hex: string) =>
  [1, 3, 5]
    .map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))
    .reduce((sum, c, i) => sum + c * [0.2126, 0.7152, 0.0722][i], 0)

const contrast = (a: string, b: string) => {
  const [x, y] = [light(a), light(b)]
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05)
}

describe('colour tokens', () => {
  it('has every token the components ask for', () => {
    const asked = new Set(Object.values(files).flatMap((code) => code.match(/--cv-\w+(?:-\w+)*/g) ?? []))
    expect([...asked].filter((name) => !tokens.includes(`${name}:`))).toEqual([])
  })

  it.each(['text', 'soft', 'faint'])('keeps %s readable on every ground, light and dark', (name) => {
    for (const ground of ['page', 'tile', 'well', 'raised'])
      for (const theme of [0, 1])
        expect(contrast(colours[name][theme], colours[ground][theme])).toBeGreaterThanOrEqual(4.5)
  })

  // pastel is light by nature: it asks for less, and the charts carry labels beside it
  it.each([
    ['vivid', 2],
    ['pastel', 1.8],
  ] as const)('keeps every %s colour visible on a card, light and dark', (mood, least) => {
    for (let n = 1; n <= 5; n++)
      for (const theme of [0, 1])
        expect(contrast(colours[`${mood}-${n}`][theme], colours.raised[theme])).toBeGreaterThanOrEqual(least)
  })
})
