import { describe, expect, it } from 'vitest'
import type { PropMeta } from './types'
import { usageSnippet } from './usage'

const props: PropMeta[] = [
  { name: 'auto', type: 'boolean', default: false, description: '' },
  { name: 'labels', type: 'boolean', default: true, description: '' },
  { name: 'every', type: 'number', default: 4, min: 2, max: 8, description: '' },
  { name: 'ink', type: 'select', options: ['Black', 'Blue'], default: 'Black', description: '' },
]

describe('usageSnippet', () => {
  it('writes a bare tag when every prop is at its default', () => {
    expect(usageSnippet('CardSwap', props, { auto: false, labels: true, every: 4, ink: 'Black' })).toBe('<CardSwap />')
  })

  it('writes only the props that changed, each in its JSX form', () => {
    expect(usageSnippet('CardSwap', props, { auto: true, labels: false, every: 6, ink: 'Blue' })).toBe(
      '<CardSwap auto labels={false} every={6} ink="Blue" />',
    )
  })
})
