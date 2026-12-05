import type { ComponentMeta } from '@registry/types'

interface ComponentCardProps {
  component: ComponentMeta
}

/** One tile of the home grid. It becomes a link once detail pages exist. */
export function ComponentCard({ component }: ComponentCardProps) {
  return (
    <article className="flex h-full flex-col gap-2 rounded-xl border border-line bg-surface p-5">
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
    </article>
  )
}
