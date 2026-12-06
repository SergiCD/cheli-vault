import { Link, createFileRoute } from '@tanstack/react-router'
import { PropsTable } from '@/components/PropsTable'
import { components, previews } from '@registry/index'

// The detail page of one component: the block large on its stage, its card
// beside it, and its props below. `$slug` is the folder name in registry/.
export const Route = createFileRoute('/components/$slug')({
  component: ComponentPage,
})

function ComponentPage() {
  const { slug } = Route.useParams()
  const component = components.find((candidate) => candidate.slug === slug)
  const Preview = previews[slug]

  if (!component) {
    return (
      <main className="px-5 py-24 text-center">
        <h1 className="text-2xl font-semibold">Este componente no existe</h1>
        <Link to="/" className="mt-4 inline-block text-muted underline underline-offset-4 hover:text-ink">
          Volver a todos los componentes
        </Link>
      </main>
    )
  }

  return (
    <main className="flex flex-col gap-3 p-3 sm:p-5">
      <section className="flex flex-col gap-3 rounded-tile bg-tile p-2 lg:flex-row lg:items-stretch">
        <div className="relative flex min-h-[420px] flex-1 items-center justify-center overflow-hidden px-6 py-20 lg:min-h-[640px]">
          <Link
            to="/"
            aria-label="Volver a todos los componentes"
            className="absolute top-3 left-3 grid size-10 place-items-center rounded-full bg-canvas text-ink shadow-sm transition-transform hover:-translate-x-0.5 focus-visible:ring-2 focus-visible:ring-ink/20 focus-visible:outline-none"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path
                d="M19 12H5m6-6-6 6 6 6"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </Link>
          {Preview && <Preview />}
        </div>

        <aside className="flex flex-col gap-4 rounded-[22px] bg-canvas p-6 lg:w-80">
          <h1 className="text-xl font-semibold tracking-tight">{component.name}</h1>
          <p className="text-muted">{component.description}</p>
          <ul className="flex flex-wrap gap-1.5" aria-label="Etiquetas">
            {component.tags.map((tag) => (
              <li key={tag} className="rounded-full bg-tile px-2.5 py-0.5 text-xs text-muted">
                {tag}
              </li>
            ))}
          </ul>
          <p className="mt-auto text-sm text-muted">
            Basado en{' '}
            {component.author.url ? (
              <a
                href={component.author.url}
                target="_blank"
                rel="noreferrer"
                className="text-ink underline underline-offset-4"
              >
                {component.author.name}
              </a>
            ) : (
              component.author.name
            )}
            . Licencia {component.license}.
          </p>
        </aside>
      </section>

      {component.props.length > 0 && (
        <section className="rounded-tile bg-tile p-6 sm:p-8">
          <h2 className="text-lg font-semibold">Props</h2>
          <PropsTable props={component.props} />
        </section>
      )}
    </main>
  )
}
