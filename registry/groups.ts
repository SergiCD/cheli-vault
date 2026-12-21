import type { ComponentMeta } from './types'

/**
 * The home page's sections, in order, and the order of the components inside
 * each: the visual pieces first, then pictures, data, text, interface pieces and inputs. A component
 * that is not listed lands in a last "Otros" section, by name.
 */
export const GROUPS = [
  {
    id: 'visual',
    title: 'Visuales',
    slugs: [
      'edge-light',
      'photo-pile',
      'holo-card',
      'boarding-pass',
      'magnetic-grid',
      'heatwave',
      'stickers',
      'wobble-lens',
    ],
  },
  {
    id: 'image',
    title: 'Imágenes',
    slugs: [
      'card-loop',
      'genie',
      'photo-swap',
      'cursor-badge',
      'image-accordion',
      'stories',
      'pixel-compare',
      'elastic-compare',
      'image-resize',
      'generate-reveal',
    ],
  },
  {
    id: 'data',
    title: 'Datos',
    slugs: ['stock-chart', 'forecast-bands', 'bar-chart', 'expense-ring', 'budget-split', 'year-heatmap'],
  },
  { id: 'text', title: 'Texto', slugs: ['scramble-text', 'drum-counter'] },
  {
    id: 'interface',
    title: 'Interfaz',
    slugs: [
      'song-player',
      'join-call',
      'dock',
      'live-pill',
      'toast-stack',
      'sticky-notes',
      'color-palette',
      'crumple-delete',
      'pill-accordion',
      'progress-tracker',
    ],
  },
  {
    id: 'input',
    title: 'Inputs',
    slugs: [
      'search-bar',
      'ghost-suggestion',
      'like-counter',
      'file-upload',
      'elastic-slider',
      'hold-button',
      'roll-confirm',
      'wheel-picker',
      'one-time-code',
      'voice-input',
      'password-strength',
      'tag-input',
      'wave-slider',
      'signature',
    ],
  },
] as const

export interface ComponentGroup {
  id: string
  title: string
  components: ComponentMeta[]
}

/** Sorts components into their sections, keeping only the sections that have any. */
export function groupComponents(components: readonly ComponentMeta[]): ComponentGroup[] {
  const groups: ComponentGroup[] = GROUPS.map((g) => ({ id: g.id, title: g.title, components: [] }))
  const others: ComponentGroup = { id: 'other', title: 'Otros', components: [] }
  for (const component of components) {
    const at = GROUPS.findIndex((g) => (g.slugs as readonly string[]).includes(component.slug))
    ;(at === -1 ? others : groups[at]).components.push(component)
  }
  for (const [i, group] of groups.entries()) {
    const order: readonly string[] = GROUPS[i].slugs
    group.components.sort((a, b) => order.indexOf(a.slug) - order.indexOf(b.slug))
  }
  others.components.sort((a, b) => a.name.localeCompare(b.name))
  return [...groups, others].filter((group) => group.components.length > 0)
}
