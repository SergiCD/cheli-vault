/**
 * The shape every `registry/<slug>/meta.ts` must follow.
 *
 * The home page reads it to draw the grid and search, and the detail page
 * reads it to build the settings panel and the props table.
 */

/** Fields every prop shares, whatever its type. */
interface BasePropMeta {
  /** The prop name exactly as the component receives it, e.g. `duration`. */
  name: string
  /** One short sentence shown in the props table. Spanish, like all UI text. */
  description: string
}

/** A number, drawn as a slider when `min` and `max` are set. */
interface NumberPropMeta extends BasePropMeta {
  type: 'number'
  default: number
  min?: number
  max?: number
  step?: number
}

/** An on/off switch. */
interface BooleanPropMeta extends BasePropMeta {
  type: 'boolean'
  default: boolean
}

/** Free text. */
interface StringPropMeta extends BasePropMeta {
  type: 'string'
  default: string
}

/** A colour, drawn as a colour picker. */
interface ColorPropMeta extends BasePropMeta {
  type: 'color'
  /** A CSS colour, e.g. `#0a0a0a`. */
  default: string
}

/** One choice from a fixed list, drawn as a dropdown. */
interface SelectPropMeta extends BasePropMeta {
  type: 'select'
  options: readonly string[]
  default: string
}

/**
 * One prop of a component. `type` decides which of the shapes above applies,
 * so TypeScript only allows `min` on numbers and `options` on selects.
 */
export type PropMeta = NumberPropMeta | BooleanPropMeta | StringPropMeta | ColorPropMeta | SelectPropMeta

/** The card of one component in the vault. */
export interface ComponentMeta {
  /** URL-safe id; must match the folder name, e.g. `rolling-counter`. */
  slug: string
  /** Display name, e.g. `Rolling counter`. */
  name: string
  /** One sentence for the home card. Spanish, like all UI text. */
  description: string
  /** Extra words the search should match, e.g. `['número', 'animación']`. */
  tags: readonly string[]
  /** SPDX id of the original license, e.g. `MIT`, or `own` for Sergi's own work. */
  license: string
  /** For own work: the project it was first built for, e.g. `Unta'l`. */
  madeFor?: string
  /** Who made the original, so we always credit them. */
  author: {
    name: string
    url?: string
  }
  props: readonly PropMeta[]
}

/**
 * A point on a component, for its demo: fractions of its box (`x: 0.5, y: 0.5`
 * is the middle), or the middle of an element inside it, found by selector.
 */
export type DemoPoint = { x: number; y: number } | { target: string }

/**
 * One step of a component's demo, played by a simulated mouse. `move` glides
 * the cursor; `click` presses and releases (after moving to `at`); `drag`
 * presses where the cursor is, glides through `path` and releases; `type`
 * types into the focused input, one character every `ms`; `wait` pauses.
 * Durations are in milliseconds.
 */
export type DemoStep =
  | { do: 'move'; to: DemoPoint; ms?: number }
  | { do: 'click'; at?: DemoPoint }
  | { do: 'drag'; path: readonly DemoPoint[]; ms?: number }
  | { do: 'type'; text: string; ms?: number }
  | { do: 'wait'; ms: number }
