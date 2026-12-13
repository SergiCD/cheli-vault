import { describe, expect, it } from 'vitest'
import { groupComponents } from './groups'
import type { ComponentMeta } from './types'

const meta = (slug: string, name = slug): ComponentMeta => ({
  slug,
  name,
  description: '',
  tags: [],
  license: 'own',
  author: { name: 'SergiCD' },
  props: [],
})

describe('groupComponents', () => {
  it('puts the visual pieces first, in the listed order', () => {
    const groups = groupComponents([meta('signature'), meta('holo-card'), meta('photo-pile')])
    expect(groups.map((g) => g.id)).toEqual(['visual', 'input'])
    expect(groups[0].components.map((c) => c.slug)).toEqual(['photo-pile', 'holo-card'])
  })

  it('sends unlisted components to a last section, by name', () => {
    const groups = groupComponents([meta('zeta', 'Zeta'), meta('alpha', 'Alpha'), meta('stories')])
    expect(groups.map((g) => g.id)).toEqual(['image', 'other'])
    expect(groups[1].components.map((c) => c.name)).toEqual(['Alpha', 'Zeta'])
  })
})
