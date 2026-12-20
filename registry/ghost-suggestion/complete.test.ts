import { describe, expect, it } from 'vitest'
import { cycle, eats, endings } from './complete'

describe('ghost suggestion', () => {
  it('offers the rest of known addresses first', () => {
    expect(endings('sa')).toEqual(['ra.molina@gmail.com', 'muel.ortiz@estudio.es'])
    expect(endings('SER')).toEqual(['gi@cheli.studio'])
    expect(endings('')).toEqual([])
  })

  it('offers domains after the at sign', () => {
    expect(endings('ana@g')).toEqual(['mail.com'])
    expect(endings('ana@')).toHaveLength(5)
    expect(endings('ana@gmail.com')).toEqual([])
  })

  it('never offers the same ending twice', () => {
    expect(endings('sara.molina@g')).toEqual(['mail.com'])
  })

  it('goes round the endings', () => {
    expect(cycle(0, 3, 1)).toBe(1)
    expect(cycle(2, 3, 1)).toBe(0)
    expect(cycle(0, 3, -1)).toBe(2)
    expect(cycle(0, 0, 1)).toBe(0)
  })

  it('knows when typing just eats into the ghost', () => {
    expect(eats('sa', 'sar', 'ra.molina@gmail.com')).toBe(true)
    expect(eats('sa', 'sam', 'ra.molina@gmail.com')).toBe(false)
    expect(eats('sar', 'sa', 'a.molina@gmail.com')).toBe(false)
  })
})
