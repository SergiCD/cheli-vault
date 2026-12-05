import { createFileRoute } from '@tanstack/react-router'
import { useState } from 'react'
import { ComponentCard } from '@/components/ComponentCard'
import { components } from '@registry/index'
import { searchComponents } from '@registry/search'

// The home page: every component in the vault, filtered as you type.
export const Route = createFileRoute('/')({
  component: Home,
})

function Home() {
  const [query, setQuery] = useState('')
  const results = searchComponents(components, query)

  return (
    <main className="mx-auto max-w-5xl px-6 py-16 sm:py-24">
      <h1 className="text-4xl font-semibold tracking-tight">Cheli Vault</h1>
      <p className="mt-3 text-muted">Componentes, tipografías y recursos en un solo sitio.</p>

      <div role="search" className="mt-10">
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
          className="w-full rounded-lg border border-line bg-surface px-4 py-3 placeholder:text-muted focus-visible:border-ink focus-visible:outline-none"
        />
      </div>

      <p className="mt-4 text-sm text-muted" aria-live="polite">
        {resultsLabel(results.length, query)}
      </p>

      {results.length > 0 && (
        <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {results.map((component) => (
            <li key={component.slug}>
              <ComponentCard component={component} />
            </li>
          ))}
        </ul>
      )}
    </main>
  )
}

/** The line above the grid: a count, or why the grid is empty. */
function resultsLabel(count: number, query: string): string {
  if (components.length === 0) return 'Aún no hay componentes. El primero llega pronto.'
  if (count === 0) return `Ningún componente coincide con «${query.trim()}».`
  return count === 1 ? '1 componente' : `${count} componentes`
}
