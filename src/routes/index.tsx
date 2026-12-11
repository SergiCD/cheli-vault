import { createFileRoute } from '@tanstack/react-router'
import { useState } from 'react'
import { ComponentCard } from '@/components/ComponentCard'
import { groupComponents } from '@registry/groups'
import { components } from '@registry/index'
import { searchComponents } from '@registry/search'
import type { ComponentMeta } from '@registry/types'

// The home page: every component in the vault in its section, or one flat
// list of matches while you search.
export const Route = createFileRoute('/')({
  component: Home,
})

function Home() {
  const [query, setQuery] = useState('')
  const results = searchComponents(components, query)
  const searching = query.trim() !== ''

  return (
    <main className="px-3 pt-10 pb-3 sm:px-5 sm:pt-16 sm:pb-5">
      <header className="flex flex-col gap-6 px-2 pb-10 sm:flex-row sm:items-end sm:justify-between sm:pb-14">
        <div>
          <h1 className="text-4xl font-semibold tracking-tight">Cheli Vault</h1>
          <p className="mt-2 text-muted">Componentes, tipografías y recursos en un solo sitio.</p>
        </div>

        <div role="search" className="w-full sm:max-w-xs">
          <label htmlFor="component-search" className="sr-only">
            Buscar componentes
          </label>
          <input
            id="component-search"
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Buscar componentes…"
            autoComplete="off"
            spellCheck={false}
            className="w-full rounded-full bg-tile px-5 py-3 placeholder:text-muted focus-visible:ring-2 focus-visible:ring-ink/20 focus-visible:outline-none"
          />
          <p className="mt-2 px-5 text-sm text-muted" aria-live="polite">
            {resultsLabel(results.length, query)}
          </p>
        </div>
      </header>

      {searching ? (
        results.length > 0 && <Wall items={results} />
      ) : (
        <div className="flex flex-col gap-12 sm:gap-16">
          {groupComponents(results).map((group) => (
            <section key={group.id} aria-labelledby={`group-${group.id}`}>
              <h2
                id={`group-${group.id}`}
                className="flex items-baseline gap-3 px-2 pb-4 text-xl font-semibold tracking-tight"
              >
                {group.title}
                <span className="text-sm font-normal text-muted tabular-nums">{group.components.length}</span>
              </h2>
              <Wall items={group.components} />
            </section>
          ))}
        </div>
      )}
    </main>
  )
}

/** Cards in masonry columns. */
function Wall({ items }: { items: readonly ComponentMeta[] }) {
  return (
    <ul className="columns-1 gap-3 md:columns-2 2xl:columns-3">
      {items.map((component) => (
        <li key={component.slug} className="mb-3 break-inside-avoid">
          <ComponentCard component={component} />
        </li>
      ))}
    </ul>
  )
}

/** The line under the search: a count, or why the wall is empty. */
function resultsLabel(count: number, query: string): string {
  if (components.length === 0) return 'Aún no hay componentes. El primero llega pronto.'
  if (count === 0) return `Ningún componente coincide con «${query.trim()}».`
  return count === 1 ? '1 componente' : `${count} componentes`
}
