import type { PreviewProps } from '@registry/index'
import type { PropMeta } from '@registry/types'

interface SettingsPanelProps {
  props: readonly PropMeta[]
  values: PreviewProps
  onChange: (name: string, value: unknown) => void
}

/**
 * One control per prop, chosen by its type: a slider row for numbers, a
 * switch for booleans, a dropdown for selects, a picker for colours.
 */
export function SettingsPanel({ props, values, onChange }: SettingsPanelProps) {
  return (
    <div className="flex flex-col gap-2">
      {props.map((prop) => (
        <Control key={prop.name} prop={prop} value={values[prop.name]} onChange={(v) => onChange(prop.name, v)} />
      ))}
    </div>
  )
}

const row = 'relative flex h-12 items-center justify-between gap-3 overflow-hidden rounded-2xl bg-tile px-4 text-sm'

function Control({ prop, value, onChange }: { prop: PropMeta; value: unknown; onChange: (value: unknown) => void }) {
  const id = `prop-${prop.name}`
  const label = <span className="relative font-medium">{prop.name}</span>

  switch (prop.type) {
    case 'number': {
      const min = prop.min ?? 0
      const max = prop.max ?? 100
      const current = typeof value === 'number' ? value : prop.default
      const fill = ((current - min) / (max - min || 1)) * 100
      return (
        // The native range input sits on top, invisible, so keyboard and
        // touch work as usual; the grey fill under it draws the value.
        <label
          htmlFor={id}
          className={`${row} cursor-ew-resize has-focus-visible:ring-2 has-focus-visible:ring-ink/20`}
        >
          <span className="absolute inset-y-0 left-0 bg-ink/8" style={{ width: `${fill}%` }} aria-hidden="true" />
          {label}
          <span className="relative font-mono tabular-nums">{current}</span>
          <input
            id={id}
            type="range"
            min={min}
            max={max}
            step={prop.step ?? 1}
            value={current}
            onChange={(event) => onChange(Number(event.target.value))}
            className="absolute inset-0 cursor-ew-resize opacity-0"
          />
        </label>
      )
    }
    case 'boolean': {
      const on = typeof value === 'boolean' ? value : prop.default
      return (
        <div className={row}>
          <span id={`${id}-label`} className="font-medium">
            {prop.name}
          </span>
          <button
            type="button"
            role="switch"
            aria-checked={on}
            aria-labelledby={`${id}-label`}
            onClick={() => onChange(!on)}
            className={`relative h-6 w-10 rounded-full transition-colors focus-visible:ring-2 focus-visible:ring-ink/20 focus-visible:outline-none ${on ? 'bg-ink' : 'bg-ink/15'}`}
          >
            <span
              className={`absolute top-0.5 left-0.5 size-5 rounded-full bg-canvas shadow-sm transition-transform ${on ? 'translate-x-4' : ''}`}
            />
          </button>
        </div>
      )
    }
    case 'select':
      return (
        <label htmlFor={id} className={row}>
          {label}
          <select
            id={id}
            value={typeof value === 'string' ? value : prop.default}
            onChange={(event) => onChange(event.target.value)}
            className="cursor-pointer bg-transparent text-right focus-visible:outline-none"
          >
            {prop.options.map((option) => (
              <option key={option}>{option}</option>
            ))}
          </select>
        </label>
      )
    case 'color':
      return (
        <label htmlFor={id} className={row}>
          {label}
          <input
            id={id}
            type="color"
            value={typeof value === 'string' ? value : prop.default}
            onChange={(event) => onChange(event.target.value)}
            className="h-7 w-10 cursor-pointer rounded-md bg-transparent"
          />
        </label>
      )
    case 'string':
      return (
        <label htmlFor={id} className={row}>
          {label}
          <input
            id={id}
            type="text"
            value={typeof value === 'string' ? value : prop.default}
            onChange={(event) => onChange(event.target.value)}
            className="min-w-0 flex-1 bg-transparent text-right focus-visible:outline-none"
          />
        </label>
      )
  }
}
