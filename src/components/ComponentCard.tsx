import { Link } from '@tanstack/react-router'
import { SlidersHorizontal } from 'lucide-react'
import { useRef } from 'react'
import { DemoButton } from '@/components/DemoButton'
import { demos, previews } from '@registry/index'
import type { ComponentMeta } from '@registry/types'

interface ComponentCardProps {
  component: ComponentMeta
}

/**
 * One tile of the home wall: the live component on a grey tile, its name in
 * a pill (always shown) and a settings button, both leading to its page, and
 * a play button that acts out what the component does. The buttons show on hover
 * or focus, and always on touch screens. The tile itself is not a link, so
 * the component stays playable.
 */
export function ComponentCard({ component }: ComponentCardProps) {
  const Preview = previews[component.slug]
  const demo = demos[component.slug]
  const previewRef = useRef<HTMLDivElement>(null)
  // Hidden until the tile is hovered or focused, on screens that can hover.
  const reveal =
    'transition-opacity duration-200 group-focus-within:opacity-100 group-hover:opacity-100 [@media(hover:hover)]:opacity-0'

  return (
    <article
      aria-label={component.name}
      className="group relative flex min-h-[300px] items-center justify-center overflow-hidden rounded-tile bg-tile px-6 py-16"
    >
      {Preview ? (
        <div ref={previewRef}>
          <Preview />
        </div>
      ) : (
        <p className="text-sm text-muted">{component.description}</p>
      )}
      <h2 className="absolute bottom-4 left-4">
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
      <div className={`absolute right-4 bottom-4 flex gap-2 ${reveal}`}>
        {demo && <DemoButton target={previewRef} steps={demo} name={component.name} />}
        <Link
          to="/components/$slug"
          params={{ slug: component.slug }}
          aria-label={`Abrir los ajustes de ${component.name}`}
          title="Ajustes"
          className="grid size-9 place-items-center rounded-full bg-canvas text-ink shadow-sm transition-transform hover:-translate-y-0.5 focus-visible:ring-2 focus-visible:ring-ink/20 focus-visible:outline-none"
        >
          <SlidersHorizontal size={16} strokeWidth={2} aria-hidden="true" />
        </Link>
      </div>
    </article>
  )
}
