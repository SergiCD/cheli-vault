import type { PreviewProps } from './index'
import type { PropMeta } from './types'

/**
 * The JSX to use a component with the values set in the panel, writing only
 * the props that differ from their default: `<Counter bounce={60} />`.
 */
export function usageSnippet(componentName: string, props: readonly PropMeta[], values: PreviewProps): string {
  const attributes = props
    .filter((prop) => values[prop.name] !== undefined && values[prop.name] !== prop.default)
    .map((prop) => attribute(prop.name, values[prop.name]))

  return attributes.length === 0 ? `<${componentName} />` : `<${componentName} ${attributes.join(' ')} />`
}

function attribute(name: string, value: unknown): string {
  if (value === true) return name
  if (typeof value === 'string') return `${name}=${JSON.stringify(value)}`
  return `${name}={${String(value)}}`
}
