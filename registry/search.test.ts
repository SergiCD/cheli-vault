import { describe, expect, it } from 'vitest'
import { searchComponents } from './search'
import type { ComponentMeta } from './types'

/** A minimal card; each test only sets the fields it cares about. */
function card(fields: Pick<ComponentMeta, 'name' | 'description' | 'tags'>): ComponentMeta {
  return {
    slug: fields.name.toLowerCase().replaceAll(' ', '-'),
    license: 'MIT',
    author: { name: 'Test' },
    props: [],
    ...fields,
  }
}

const counter = card({
  name: 'Rolling counter',
  description: 'Un número que rueda hasta su valor.',
  tags: ['animación'],
})
const compare = card({
  name: 'Image compare',
  description: 'Dos imágenes con un divisor que se arrastra.',
  tags: ['foto', 'antes y después'],
})
const all = [counter, compare]

const names = (result: readonly ComponentMeta[]) => result.map((component) => component.name)

describe('searchComponents', () => {
  it('returns every component when the query is empty or blank', () => {
    expect(searchComponents(all, '')).toEqual(all)
    expect(searchComponents(all, '   ')).toEqual(all)
  })

  it('matches the name, the description and the tags', () => {
    expect(names(searchComponents(all, 'counter'))).toEqual(['Rolling counter'])
    expect(names(searchComponents(all, 'divisor'))).toEqual(['Image compare'])
    expect(names(searchComponents(all, 'foto'))).toEqual(['Image compare'])
  })

  it('ignores case and accents', () => {
    expect(names(searchComponents(all, 'NUMERO'))).toEqual(['Rolling counter'])
    expect(names(searchComponents(all, 'animacion'))).toEqual(['Rolling counter'])
  })

  it('needs every word to match', () => {
    expect(names(searchComponents(all, 'image foto'))).toEqual(['Image compare'])
    expect(searchComponents(all, 'image animación')).toEqual([])
  })

  it('returns an empty list when nothing matches', () => {
    expect(searchComponents(all, 'acordeón')).toEqual([])
  })
})
