import { Link } from '@tanstack/react-router'
import { previews } from '@registry/index'
import type { ComponentMeta } from '@registry/types'

interface ComponentCardProps {
  component: ComponentMeta
}

/**
 * One tile of the home wall: the live component on a grey tile, and its name
 * in a pill that links to its page. The pill shows on hover or focus, and
 * always on touch screens. The tile itself is not a link, so the component
 * stays playable.
 */
export function ComponentCard({ component }: ComponentCardProps) {
  const Preview = previews[component.slug]

  return (
    <article
      aria-label={component.name}
      className="group relative flex min-h-[300px] items-center justify-center overflow-hidden rounded-tile bg-tile px-6 py-16"
    >
      {Preview ? <Preview /> : <p className="text-sm text-muted">{component.description}</p>}
      <h2 className="absolute bottom-4 left-4 transition-opacity duration-200 group-focus-within:opacity-100 group-hover:opacity-100 [@media(hover:hover)]:opacity-0">
        <Link
          to="/components/$slug"
          params={{ slug: component.slug }}
          className="flex items-center gap-1.5 rounded-full bg-canvas py-1.5 pr-2.5 pl-3 text-sm font-medium shadow-sm transition-transform hover:-translate-y-0.5 focus-visible:ring-2 focus-visible:ring-ink/20 focus-visible:outline-none"
        >
          {component.name}
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path
              d="M5 12h14m-6-6 6 6-6 6"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </Link>
      </h2>
    </article>
  )
}
