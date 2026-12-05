import { previews } from '@registry/index'
import type { ComponentMeta } from '@registry/types'

interface ComponentCardProps {
  component: ComponentMeta
}

/** One tile of the home grid: the live component on top, its card below. */
export function ComponentCard({ component }: ComponentCardProps) {
  const Preview = previews[component.slug]

  return (
    <article className="flex h-full flex-col overflow-hidden rounded-xl border border-line bg-surface">
      {Preview && (
        <div className="flex h-[440px] items-center justify-center overflow-hidden border-b border-line bg-canvas">
          <Preview />
        </div>
      )}
      <div className="flex flex-1 flex-col gap-2 p-5">
        <h2 className="font-medium">{component.name}</h2>
        <p className="text-sm text-muted">{component.description}</p>
        {component.tags.length > 0 && (
          <ul className="mt-auto flex flex-wrap gap-1.5 pt-3" aria-label="Etiquetas">
            {component.tags.map((tag) => (
              <li key={tag} className="rounded-full bg-canvas px-2.5 py-0.5 text-xs text-muted">
                {tag}
              </li>
            ))}
          </ul>
        )}
      </div>
    </article>
  )
}
