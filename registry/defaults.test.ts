import { describe, expect, it } from 'vitest'
import { defaultValues } from './defaults'

describe('defaultValues', () => {
  it('maps every prop to its default', () => {
    expect(
      defaultValues([
        { name: 'auto', type: 'boolean', default: false, description: '' },
        { name: 'every', type: 'number', default: 4, min: 2, max: 8, description: '' },
        { name: 'ink', type: 'select', options: ['Black', 'Blue'], default: 'Black', description: '' },
      ]),
    ).toEqual({ auto: false, every: 4, ink: 'Black' })
  })

  it('returns an empty object for a component without props', () => {
    expect(defaultValues([])).toEqual({})
  })
})
