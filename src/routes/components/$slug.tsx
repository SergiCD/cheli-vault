import { Link, createFileRoute } from '@tanstack/react-router'
import { useRef, useState } from 'react'
import { CodeView } from '@/components/CodeView'
import { DemoButton } from '@/components/DemoButton'
import { PropsTable } from '@/components/PropsTable'
import { SettingsPanel } from '@/components/SettingsPanel'
import { defaultValues } from '@registry/defaults'
import { components, demos, previews, sources } from '@registry/index'
import type { ComponentMeta } from '@registry/types'
import { usageSnippet } from '@registry/usage'

// The detail page of one component: the block large on its stage (or its
// code), a panel to tune its props live, and its props table below. `$slug` is the folder
// name in registry/.
export const Route = createFileRoute('/components/$slug')({
  component: ComponentPage,
})

function ComponentPage() {
  const { slug } = Route.useParams()
  const component = components.find((candidate) => candidate.slug === slug)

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

  // The key starts the settings afresh when you move to another component.
  return <ComponentDetail key={component.slug} component={component} />
}

function ComponentDetail({ component }: { component: ComponentMeta }) {
  const Preview = previews[component.slug]
  const demo = demos[component.slug]
  const previewRef = useRef<HTMLDivElement>(null)
  const [values, setValues] = useState(() => defaultValues(component.props))
  const [view, setView] = useState<'preview' | 'code'>('preview')
  const changed = component.props.some((prop) => values[prop.name] !== prop.default)
  const files = sources[component.slug] ?? []
  // The component's name is its main file's: `Counter.tsx` → `Counter`.
  const componentName = files[0]?.name.replace(/\.tsx$/, '') ?? 'Component'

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
          <div
            role="tablist"
            aria-label="Vista"
            className="absolute top-3 left-1/2 flex -translate-x-1/2 gap-1 rounded-full bg-canvas p-1 shadow-sm"
          >
            {(['preview', 'code'] as const).map((option) => (
              <button
                key={option}
                type="button"
                role="tab"
                aria-selected={view === option}
                onClick={() => setView(option)}
                className={`rounded-full px-4 py-1.5 text-sm font-medium transition-colors focus-visible:ring-2 focus-visible:ring-ink/20 focus-visible:outline-none ${view === option ? 'bg-ink text-canvas' : 'text-muted hover:text-ink'}`}
              >
                {option === 'preview' ? 'Vista previa' : 'Código'}
              </button>
            ))}
          </div>
          {view === 'preview' ? (
            <>
              {Preview && (
                <div ref={previewRef}>
                  <Preview {...values} />
                </div>
              )}
              {demo && (
                <DemoButton
                  target={previewRef}
                  steps={demo}
                  name={component.name}
                  className="absolute right-3 bottom-3"
                />
              )}
            </>
          ) : (
            <CodeView
              slug={component.slug}
              usage={usageSnippet(componentName, component.props, values)}
              files={files}
            />
          )}
        </div>

        <aside className="flex flex-col gap-4 rounded-[22px] bg-canvas p-5 lg:w-80">
          <div className="flex items-center justify-between gap-3">
            <h1 className="text-xl font-semibold tracking-tight">{component.name}</h1>
            {changed && (
              <button
                type="button"
                onClick={() => setValues(defaultValues(component.props))}
                className="rounded-full px-3 py-1 text-sm text-muted transition-colors hover:bg-tile hover:text-ink focus-visible:ring-2 focus-visible:ring-ink/20 focus-visible:outline-none"
              >
                Restablecer
              </button>
            )}
          </div>

          <SettingsPanel
            props={component.props}
            values={values}
            onChange={(name, value) => setValues((current) => ({ ...current, [name]: value }))}
          />

          <p className="text-muted">{component.description}</p>
          <p className="mt-auto text-sm text-muted">
            {component.license === 'own' ? 'Creado por ' : 'Basado en '}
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
            {component.license === 'own'
              ? component.madeFor
                ? ` para ${component.madeFor}.`
                : '.'
              : `. Licencia ${component.license}.`}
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
