import { describe, expect, it } from 'vitest'
import { LONGEST, clean, shakePath, split, springPath, twinOf } from './tags'

describe('tag input', () => {
  it('cleans a typed word into a tag', () => {
    expect(clean('  diseño   web ')).toBe('diseño web')
    expect(clean('   ')).toBe('')
    expect(clean('x'.repeat(40))).toHaveLength(LONGEST)
  })

  it('finds a twin whatever the case or accents', () => {
    const tags = ['Diseño', 'React']
    expect(twinOf(tags, 'diseno')).toBe(0)
    expect(twinOf(tags, ' REACT ')).toBe(1)
    expect(twinOf(tags, 'Vue')).toBe(-1)
  })

  it('splits a pasted list and drops repeats and empties', () => {
    expect(split('react, Vue;; vue\nTypeScript, ')).toEqual(['react', 'Vue', 'TypeScript'])
  })

  it('springs past the goal and settles on it', () => {
    const path = springPath(0.6, 1, 520, 16)
    expect(path[0]).toBe(0.6)
    expect(path.at(-1)).toBe(1)
    expect(Math.max(...path)).toBeGreaterThan(1)
  })

  it('shakes both ways and ends still', () => {
    const path = shakePath(6)
    expect(Math.max(...path)).toBeGreaterThan(3)
    expect(Math.min(...path)).toBeLessThan(-1)
    expect(path.at(-1)).toBe(0)
  })
})
