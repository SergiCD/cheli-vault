import type { PreviewProps } from './index'
import type { PropMeta } from './types'

/** Every prop at its default: where the settings panel starts, and resets to. */
export function defaultValues(props: readonly PropMeta[]): PreviewProps {
  return Object.fromEntries(props.map((prop) => [prop.name, prop.default]))
}
