import { describe, expect, it } from 'vitest'
import { handleAt, search, TEXT } from './search'

const ITEMS = [{ label: 'Fotos de Lisboa' }, { label: 'Lista de la compra' }, { label: 'Árbol' }, { label: 'Realista' }]

describe('search bar', () => {
  it('puts what starts that way first, then words, then the rest', () => {
    expect(search(ITEMS, 'lis', 5).map((i) => i.label)).toEqual(['Lista de la compra', 'Fotos de Lisboa', 'Realista'])
  })

  it('ignores accents and capitals, and says where the match is', () => {
    expect(search(ITEMS, 'ARB', 5)).toEqual([{ label: 'Árbol', id: 2, from: 0, to: 3 }])
    expect(search(ITEMS, 'lisb', 5)[0]).toMatchObject({ from: 9, to: 13 })
  })

  it('offers the first ones with nothing typed, and nothing when there is nothing', () => {
    expect(search(ITEMS, '', 2).map((i) => i.id)).toEqual([0, 1])
    expect(search(ITEMS, 'zz', 5)).toEqual([])
  })

  it('stands the handle up as a cursor', () => {
    expect(handleAt(1)).toEqual({ x1: TEXT, y1: 19, x2: TEXT, y2: 37 })
    expect(handleAt(0).x2).toBeGreaterThan(handleAt(0).x1)
  })
})
