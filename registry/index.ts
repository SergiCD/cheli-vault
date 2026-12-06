import type { ComponentType } from 'react'
import type { ComponentMeta } from './types'

// Vite finds every `registry/<slug>/meta.ts` at build time, so adding a
// component folder is enough for it to show up on the home page.
const modules = import.meta.glob<{ meta: ComponentMeta }>('./*/meta.ts', { eager: true })

/** Every component in the vault, sorted by name. */
export const components: readonly ComponentMeta[] = Object.values(modules)
  .map((module) => module.meta)
  .toSorted((a, b) => a.name.localeCompare(b.name))

// Each folder may also have a `preview.tsx` that renders the component with
// its default props; the home card draws it live.
const previewModules = import.meta.glob<{ default: ComponentType<PreviewProps> }>('./*/preview.tsx', { eager: true })

/** Prop values by name, as the settings panel tunes them. */
export type PreviewProps = Record<string, unknown>

/** The live preview of each component, keyed by slug. */
export const previews: Readonly<Record<string, ComponentType<PreviewProps>>> = Object.fromEntries(
  Object.entries(previewModules).map(([path, module]) => [path.split('/')[1], module.default]),
)
