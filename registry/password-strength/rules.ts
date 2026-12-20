// What makes a password strong here: four rules, the time a fast attacker
// would need to guess it, and the words that say what is still missing.

export interface Rule {
  /** The chip's label: "8+ letras". */
  label: (min: number) => string
  /** What is missing, in a sentence: "un número". */
  need: (min: number) => string
  test: (password: string, min: number) => boolean
}

export const RULES: readonly Rule[] = [
  {
    label: (min) => `${min}+ letras`,
    need: (min) => `${min} caracteres`,
    test: (password, min) => [...password].length >= min,
  },
  { label: () => 'Mayúscula', need: () => 'una mayúscula', test: (password) => /\p{Lu}/u.test(password) },
  { label: () => 'Número', need: () => 'un número', test: (password) => /\d/.test(password) },
  { label: () => 'Símbolo', need: () => 'un símbolo', test: (password) => /[^\p{L}\d\s]/u.test(password) },
]

/** Which rules the password meets, in the order of the chips. */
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

/** Guesses a second for an offline attack on a fast hash. */
const RATE = 1e10

/**
 * Seconds to guess the password by brute force: every character could be any
 * of the kinds of character it uses, and on average half the space is tried.
 */
export function crackSeconds(password: string): number {
  const chars = [...password]
  if (chars.length === 0) return 0
  let pool = 0
  if (/\p{Ll}/u.test(password)) pool += 26
  if (/\p{Lu}/u.test(password)) pool += 26
  if (/\d/.test(password)) pool += 10
  if (/[^\p{L}\d]/u.test(password)) pool += 33
  return Math.pow(pool, chars.length) / 2 / RATE
}

const MINUTE = 60
const HOUR = 3600
const DAY = 86400
const MONTH = 2629800
const YEAR = 31557600
const CENTURY = YEAR * 100

/** 2500 → "2.500": Spanish groups thousands with a dot, four-digit numbers too. */
const group = (n: number) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.')

const plural = (n: number, one: string, many: string) => `${group(n)} ${n === 1 ? one : many}`

/** The time to guess it, in words a person reads at a glance: "3 siglos". */
export function crackTime(seconds: number): string {
  if (seconds < 1) return 'al instante'
  if (seconds < MINUTE) return plural(Math.floor(seconds), 'segundo', 'segundos')
  if (seconds < HOUR) return plural(Math.floor(seconds / MINUTE), 'minuto', 'minutos')
  if (seconds < DAY) return plural(Math.floor(seconds / HOUR), 'hora', 'horas')
  if (seconds < MONTH) return plural(Math.floor(seconds / DAY), 'día', 'días')
  if (seconds < YEAR) return plural(Math.floor(seconds / MONTH), 'mes', 'meses')
  if (seconds < CENTURY) return plural(Math.floor(seconds / YEAR), 'año', 'años')
  const centuries = Math.floor(seconds / CENTURY)
  return centuries < 1e6 ? plural(centuries, 'siglo', 'siglos') : 'una eternidad'
}
