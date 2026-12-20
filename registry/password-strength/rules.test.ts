import { describe, expect, it } from 'vitest'
import { check, crackSeconds, crackTime, missing, verdict } from './rules'

describe('password strength', () => {
  it('checks each rule on its own', () => {
    expect(check('', 8)).toEqual([false, false, false, false])
    expect(check('abcdefgh', 8)).toEqual([true, false, false, false])
    expect(check('Ñandú', 8)).toEqual([false, true, false, false])
    expect(check('Cielo-2026!', 8)).toEqual([true, true, true, true])
  })

  it('counts length in letters, not bytes', () => {
    expect(check('ñññññ', 5)[0]).toBe(true)
    expect(check('ñññññ', 6)[0]).toBe(false)
  })

  it('names how strong it is', () => {
    expect(verdict('', 8)).toBe('')
    expect(verdict('abc', 8)).toBe('Muy débil')
    expect(verdict('Cielo-2026!', 8)).toBe('Segura')
  })

  it('lists what is missing in plain Spanish', () => {
    expect(missing('Cielo-2026!', 8)).toBe('')
    expect(missing('cielo2026', 8)).toBe('una mayúscula y un símbolo')
    expect(missing('', 10)).toBe('10 caracteres, una mayúscula, un número y un símbolo')
  })

  it('takes longer to guess with every kind and every letter added', () => {
    expect(crackSeconds('')).toBe(0)
    expect(crackSeconds('cielo')).toBeLessThan(crackSeconds('cielos'))
    expect(crackSeconds('cielos')).toBeLessThan(crackSeconds('Cielos'))
    expect(crackSeconds('Cielo2026')).toBeLessThan(crackSeconds('Cielo-2026'))
  })

  it('says the time in words', () => {
    expect(crackTime(0.2)).toBe('al instante')
    expect(crackTime(1)).toBe('1 segundo')
    expect(crackTime(7200)).toBe('2 horas')
    expect(crackTime(86400 * 3)).toBe('3 días')
    expect(crackTime(31557600 * 300)).toBe('3 siglos')
    expect(crackTime(31557600 * 100 * 190000)).toBe('190.000 siglos')
    expect(crackTime(1e30)).toBe('una eternidad')
    expect(crackTime(crackSeconds('Cielo-2026-Mar'))).not.toBe('al instante')
  })
})
