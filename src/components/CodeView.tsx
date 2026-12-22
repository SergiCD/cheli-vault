import { useEffect, useState } from 'react'
import type { SourceFile } from '@registry/index'

interface CodeViewProps {
  /** The component to install. */
  slug: string
  /** How to use the component with the current settings. */
  usage: string
  files: readonly SourceFile[]
}

/** The command that installs one item of the library, from wherever this site is served. */
const installCommand = (item: string) => `npx shadcn@latest add ${window.location.origin}/r/${item}.json`

/** How to install it, the usage line and each source file, one tab per file, ready to copy. */
export function CodeView({ slug, usage, files }: CodeViewProps) {
  const [active, setActive] = useState(0)
  // The text of the last file read; it only counts while that file is the open one.
  const [loaded, setLoaded] = useState<{ name: string; text: string } | null>(null)
  const file = files[active]
  const code = file && loaded?.name === file.name ? loaded.text : null

  useEffect(() => {
    if (!file) return
    let current = true
    void file.load().then((text) => {
      if (current) setLoaded({ name: file.name, text })
    })
    return () => {
      current = false
    }
  }, [file])

  return (
    <div className="flex w-full max-w-3xl flex-col gap-3 self-stretch">
      <CodeBlock label="Instalar" code={installCommand(slug)} />
      <CodeBlock label="Colores" code={installCommand('tokens')} />
      <CodeBlock label="Uso" code={usage} />
      <p className="px-5 text-sm text-muted">
        Funciona en cualquier proyecto de React. Trae sus estilos y un{' '}
        <code className="font-mono text-xs">example.tsx</code> con datos de muestra. Los colores son opcionales: añaden
        el modo oscuro y se instalan una sola vez.
      </p>

      {files.length > 0 && (
        <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-[22px] bg-canvas">
          <div role="tablist" aria-label="Archivos" className="flex gap-1 border-b border-ink/10 p-2">
            {files.map((source, index) => (
              <button
                key={source.name}
                type="button"
                role="tab"
                aria-selected={index === active}
                onClick={() => setActive(index)}
                className={`rounded-full px-3 py-1.5 font-mono text-xs transition-colors focus-visible:ring-2 focus-visible:ring-ink/20 focus-visible:outline-none ${index === active ? 'bg-tile text-ink' : 'text-muted hover:text-ink'}`}
              >
                {source.name}
              </button>
            ))}
            <CopyButton text={code ?? ''} disabled={code === null} className="ml-auto" />
          </div>
          <pre role="tabpanel" className="max-h-[520px] overflow-auto p-5 font-mono text-xs leading-relaxed">
            <code>{code ?? 'Cargando…'}</code>
          </pre>
        </div>
      )}
    </div>
  )
}

function CodeBlock({ label, code }: { label: string; code: string }) {
  return (
    <div className="flex items-center gap-3 rounded-[22px] bg-canvas py-2 pr-2 pl-5">
      <span className="w-12 shrink-0 text-xs text-muted">{label}</span>
      <code className="min-w-0 flex-1 overflow-x-auto font-mono text-sm whitespace-nowrap">{code}</code>
      <CopyButton text={code} />
    </div>
  )
}

function CopyButton({ text, disabled, className = '' }: { text: string; disabled?: boolean; className?: string }) {
  const [state, setState] = useState<'idle' | 'copied' | 'failed'>('idle')

  useEffect(() => {
    if (state === 'idle') return
    const timer = window.setTimeout(() => setState('idle'), 1600)
    return () => window.clearTimeout(timer)
  }, [state])

  return (
    <button
      type="button"
      disabled={disabled}
      onClick={() => {
        // The clipboard can be refused (an embedded browser, no permission).
        navigator.clipboard.writeText(text).then(
          () => setState('copied'),
          () => setState('failed'),
        )
      }}
      className={`rounded-full bg-ink px-3 py-1.5 text-xs font-medium text-canvas transition-transform hover:-translate-y-0.5 focus-visible:ring-2 focus-visible:ring-ink/20 focus-visible:outline-none active:translate-y-0 disabled:opacity-40 ${className}`}
    >
      <span aria-live="polite">
        {state === 'copied' ? 'Copiado' : state === 'failed' ? 'No se pudo copiar' : 'Copiar'}
      </span>
    </button>
  )
}
