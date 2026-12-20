import { describe, expect, it } from 'vitest'
import { eats, endings, nameOf, step } from './complete'

describe('ghost suggestion', () => {
  it('offers the rest of known addresses first', () => {
    expect(endings('sa')).toEqual(['ra.molina@gmail.com', 'muel.ortiz@estudio.es'])
    expect(endings('SER')).toEqual(['gi@cheli.studio'])
    expect(endings('')).toHaveLength(4)
    expect(endings(' ')).toEqual([])
  })

  it('offers domains after the at sign', () => {
    expect(endings('ana@g')).toEqual(['mail.com'])
    expect(endings('ana@')).toHaveLength(5)
    expect(endings('ana@gmail.com')).toEqual([])
  })

  it('never offers the same ending twice', () => {
    expect(endings('sara.molina@g')).toEqual(['mail.com'])
  })

  it('rolls the drum and stops at both ends', () => {
    expect(step(0, 3, 1)).toBe(1)
    expect(step(2, 3, 1)).toBe(2)
    expect(step(0, 3, -1)).toBe(0)
    expect(step(0, 0, 1)).toBe(0)
  })

  it('names who is behind an address', () => {
    expect(nameOf('Sara.Molina@gmail.com')).toBe('Sara Molina')
    expect(nameOf('ana@gmail.com')).toBe('ana')
  })

  it('knows when typing just eats into the ghost', () => {
    expect(eats('sa', 'sar', 'ra.molina@gmail.com')).toBe(true)
    expect(eats('sa', 'sam', 'ra.molina@gmail.com')).toBe(false)
    expect(eats('sar', 'sa', 'a.molina@gmail.com')).toBe(false)
  })
})
