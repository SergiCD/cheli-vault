import type { PropMeta } from '@registry/types'

interface PropsTableProps {
  props: readonly PropMeta[]
}

/** Every prop of a component: its name, type, default and range. */
export function PropsTable({ props }: PropsTableProps) {
  return (
    <div className="mt-4 overflow-x-auto">
      <table className="w-full min-w-[560px] text-left text-sm">
        <thead className="text-muted">
          <tr>
            <th className="py-2 pr-4 font-normal">Prop</th>
            <th className="py-2 pr-4 font-normal">Tipo</th>
            <th className="py-2 pr-4 font-normal">Por defecto</th>
            <th className="py-2 pr-4 font-normal">Rango</th>
            <th className="py-2 font-normal">Qué hace</th>
          </tr>
        </thead>
        <tbody>
          {props.map((prop) => (
            <tr key={prop.name} className="border-t border-ink/10">
              <td className="py-3 pr-4 font-mono">{prop.name}</td>
              <td className="py-3 pr-4 text-muted">{prop.type}</td>
              <td className="py-3 pr-4 font-mono">{String(prop.default)}</td>
              <td className="py-3 pr-4 text-muted">{range(prop)}</td>
              <td className="py-3">{prop.description}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

/** The allowed values, written for people: `0–100`, `Black / Blue` or a dash. */
function range(prop: PropMeta): string {
  if (prop.type === 'number' && prop.min !== undefined && prop.max !== undefined) {
    return `${prop.min}–${prop.max}`
  }
  if (prop.type === 'select') return prop.options.join(' / ')
  if (prop.type === 'boolean') return 'sí / no'
  return '—'
}
