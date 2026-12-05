import type { ComponentMeta } from './types'

/** Lower-case and strip accents, so `Número` and `numero` compare equal. */
function normalize(text: string): string {
  return text
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
}

/**
 * Filter components by what the user typed. Every word must appear in the
 * name, description or tags; an empty query returns everything.
 */
export function searchComponents(components: readonly ComponentMeta[], query: string): readonly ComponentMeta[] {
  const words = normalize(query).split(/\s+/).filter(Boolean)
  if (words.length === 0) return components

  return components.filter((component) => {
    const text = normalize([component.name, component.description, ...component.tags].join(' '))
    return words.every((word) => text.includes(word))
  })
}
