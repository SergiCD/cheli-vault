// What makes a password strong here: four rules, one per pin of the lock,
// and the words that say how far along it is and what is still missing.

export interface Rule {
  /** Short mark under the pin. */
  mark: (min: number) => string
  /** What is missing, in a sentence: "un número". */
  need: (min: number) => string
  test: (password: string, min: number) => boolean
}

export const RULES: readonly Rule[] = [
  {
    mark: (min) => `${min}+`,
    need: (min) => `${min} caracteres`,
    test: (password, min) => [...password].length >= min,
  },
  { mark: () => 'A', need: () => 'una mayúscula', test: (password) => /\p{Lu}/u.test(password) },
  { mark: () => '1', need: () => 'un número', test: (password) => /\d/.test(password) },
  { mark: () => '#', need: () => 'un símbolo', test: (password) => /[^\p{L}\d\s]/u.test(password) },
]

/** Which rules the password meets, in the order of the pins. */
export function check(password: string, min: number): boolean[] {
  return RULES.map((rule) => rule.test(password, min))
}

const VERDICTS = ['Muy débil', 'Débil', 'Floja', 'Casi', 'Segura']

/** One word for how strong it is; empty while nothing is typed. */
export function verdict(password: string, min: number): string {
  if (!password) return ''
  return VERDICTS[check(password, min).filter(Boolean).length]
}

/** "un número y un símbolo": what is still missing, as a list in Spanish. */
export function missing(password: string, min: number): string {
  const needs = RULES.filter((rule) => !rule.test(password, min)).map((rule) => rule.need(min))
  if (needs.length <= 1) return needs.join('')
  return `${needs.slice(0, -1).join(', ')} y ${needs.at(-1)}`
}
