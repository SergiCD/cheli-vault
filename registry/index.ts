import type { ComponentMeta } from './types'

// Vite finds every `registry/<slug>/meta.ts` at build time, so adding a
// component folder is enough for it to show up on the home page.
const modules = import.meta.glob<{ meta: ComponentMeta }>('./*/meta.ts', { eager: true })

/** Every component in the vault, sorted by name. */
export const components: readonly ComponentMeta[] = Object.values(modules)
  .map((module) => module.meta)
  .toSorted((a, b) => a.name.localeCompare(b.name))
