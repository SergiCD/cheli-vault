import { Link, createFileRoute, useRouter } from '@tanstack/react-router'
import { useEffect, useState } from 'react'
import { Brand } from '@/components/Brand'
import { ComponentCard } from '@/components/ComponentCard'
import { Headline } from '@/components/Headline'
import { groupComponents } from '@registry/groups'
import { components } from '@registry/index'
import { searchComponents } from '@registry/search'
import type { ComponentMeta } from '@registry/types'

// The home page: every component in the vault in its section, or one flat
// list of matches while you search.
export const Route = createFileRoute('/')({
  component: Home,
})

const groups = groupComponents(components)

/** Going to a section glides there, unless the visitor prefers less motion. */
const glide = window.matchMedia('(prefers-reduced-motion: reduce)').matches || { behavior: 'smooth' as const }

function Home() {
  const [query, setQuery] = useState('')
  const results = searchComponents(components, query)
  const searching = query.trim() !== ''
  const router = useRouter()

  // Going to a section brings the sections back, if you were searching.
  useEffect(() => router.subscribe('onBeforeNavigate', () => setQuery('')), [router])

  return (
    <main className="px-3 pt-4 pb-3 sm:px-5 sm:pt-6 sm:pb-5">
      <header className="px-2 pb-12 sm:pb-16">
        <Brand />
        <div className="-mx-2 overflow-x-clip px-2 pt-12 sm:pt-20">
          <Headline />
        </div>

        <div className="mt-8 flex flex-col gap-8 sm:mt-10 lg:flex-row lg:items-end lg:justify-between lg:gap-12">
          <p className="max-w-[34rem] text-lg text-pretty text-muted">
            Piezas hechas a mano con React y TypeScript. Pruébalas aquí mismo, ajústalas a tu gusto y copia el código.
            Sin librerías de animación, en claro y oscuro, con ratón, táctil y teclado.
          </p>

          <div role="search" className="w-full shrink-0 lg:max-w-sm">
            <label htmlFor="component-search" className="sr-only">
              Buscar componentes
            </label>
            <input
              id="component-search"
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={`Buscar entre ${components.length} componentes…`}
              autoComplete="off"
              spellCheck={false}
              className="w-full rounded-full bg-tile px-6 py-4 placeholder:text-muted focus-visible:ring-2 focus-visible:ring-ink/20 focus-visible:outline-none"
            />
          </div>
        </div>

        {/* The sections while you browse; how many match while you search. */}
        <div className="mt-8 flex min-h-10 items-center sm:mt-10">
          <p className={searching ? 'text-muted' : 'sr-only'} aria-live="polite">
            {searching && resultsLabel(results.length, query)}
          </p>
          {!searching && (
            <nav aria-label="Secciones">
              <ul className="flex flex-wrap gap-2">
                {groups.map((group) => (
                  <li key={group.id}>
                    <Link
                      to="/"
                      hash={`group-${group.id}`}
                      hashScrollIntoView={glide}
                      className="flex items-baseline gap-2 rounded-full bg-tile px-4 py-2 font-medium transition-transform hover:-translate-y-0.5 focus-visible:ring-2 focus-visible:ring-ink/20 focus-visible:outline-none"
                    >
                      {group.title}
                      <span className="text-sm font-normal text-muted tabular-nums">{group.components.length}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          )}
        </div>
      </header>

      {searching ? (
        results.length > 0 && <Wall items={results} />
      ) : (
        <div className="flex flex-col gap-12 sm:gap-16">
          {groups.map((group) => (
            <section key={group.id} aria-labelledby={`group-${group.id}`}>
              <h2
                id={`group-${group.id}`}
                className="flex scroll-mt-5 items-baseline gap-3 px-2 pb-4 text-xl font-semibold tracking-tight"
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

/** How many components match, or that none does. */
function resultsLabel(count: number, query: string): string {
  if (count === 0) return `Ningún componente coincide con «${query.trim()}».`
  return count === 1 ? '1 componente' : `${count} componentes`
}
