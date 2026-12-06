import { previews } from '@registry/index'
import type { ComponentMeta } from '@registry/types'

interface ComponentCardProps {
  component: ComponentMeta
}

/**
 * One tile of the home wall: the live component on a grey tile, with its
 * name in a pill that shows on hover (always on touch screens).
 */
export function ComponentCard({ component }: ComponentCardProps) {
  const Preview = previews[component.slug]

  return (
    <article
      aria-label={component.name}
      className="group relative flex min-h-[300px] items-center justify-center overflow-hidden rounded-tile bg-tile px-6 py-16"
    >
      {Preview ? <Preview /> : <p className="text-sm text-muted">{component.description}</p>}
      <h2 className="pointer-events-none absolute bottom-4 left-4 rounded-full bg-canvas px-3 py-1.5 text-sm font-medium shadow-sm transition-opacity duration-200 group-focus-within:opacity-100 group-hover:opacity-100 [@media(hover:hover)]:opacity-0">
        {component.name}
      </h2>
    </article>
  )
}
