import type { ComponentType } from 'react'
import { groupComponents } from './groups'
import type { ComponentMeta, DemoStep } from './types'

// Vite finds every `registry/<slug>/meta.ts` at build time, so adding a
// component folder is enough for it to show up on the home page.
const modules = import.meta.glob<{ meta: ComponentMeta }>('./*/meta.ts', { eager: true })

/** Every component in the vault, in the home page's order (see groups.ts). */
export const components: readonly ComponentMeta[] = groupComponents(
  Object.values(modules).map((module) => module.meta),
).flatMap((group) => group.components)

// Each folder may also have a `preview.tsx` that renders the component with
// its default props; the home card draws it live.
const previewModules = import.meta.glob<{ default: ComponentType<PreviewProps> }>('./*/preview.tsx', { eager: true })

/** Prop values by name, as the settings panel tunes them. */
export type PreviewProps = Record<string, unknown>

/** The live preview of each component, keyed by slug. */
export const previews: Readonly<Record<string, ComponentType<PreviewProps>>> = Object.fromEntries(
  Object.entries(previewModules).map(([path, module]) => [path.split('/')[1], module.default]),
)

// The source files of every component (not its preview or card), loaded as
// text only when the code tab asks for them.
const sourceModules = import.meta.glob<string>(
  ['./*/*.{tsx,ts,css}', '!./*/preview.tsx', '!./*/{meta,demo}.ts', '!./*/*.test.ts'],
  { query: '?raw', import: 'default' },
)

/** One file of a component's source, read on demand. */
export interface SourceFile {
  name: string
  load: () => Promise<string>
}

const rank = (name: string) => ['.tsx', '.ts', '.css'].findIndex((end) => name.endsWith(end))

/** Each component's source files, keyed by slug, the component, its helpers, its styles. */
export const sources: Readonly<Record<string, readonly SourceFile[]>> = Object.entries(sourceModules).reduce<
  Record<string, SourceFile[]>
>((bySlug, [path, load]) => {
  const [, slug, name] = path.split('/')
  ;(bySlug[slug] ??= []).push({ name, load })
  bySlug[slug].sort((a, b) => rank(a.name) - rank(b.name))
  return bySlug
}, {})

// Each folder may also have a `demo.ts`: the steps the play button acts out
// with a simulated mouse.
const demoModules = import.meta.glob<{ demo: readonly DemoStep[] }>('./*/demo.ts', { eager: true })

/** The demo of each component that has one, keyed by slug. */
export const demos: Readonly<Record<string, readonly DemoStep[]>> = Object.fromEntries(
  Object.entries(demoModules).map(([path, module]) => [path.split('/')[1], module.demo]),
)
