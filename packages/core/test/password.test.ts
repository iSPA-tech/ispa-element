import { describe, expect, it } from 'vitest'
import { checkPassword, defaultPasswordRules, passwordLevel } from '../src/password.ts'

const rules = defaultPasswordRules(8)
const check = (value: string) => checkPassword(value, rules)

describe('defaultPasswordRules', () => {
  it('lists the five ids in order', () => {
    expect(rules.map((r) => r.id)).toEqual(['length', 'lower', 'upper', 'number', 'symbol'])
  })

  it('length follows minLength', () => {
    expect(defaultPasswordRules(3)[0]!.test('abc')).toBe(true)
    expect(defaultPasswordRules(4)[0]!.test('abc')).toBe(false)
  })
})

describe('checkPassword', () => {
  it('scores 0 for an empty value and does not crash', () => {
    expect(check('')).toEqual({ passed: [], score: 0 })
  })

  it('a value of only spaces scores 0 and passes no letter rule', () => {
    const result = check('          ')
    expect(result.score).toBe(0)
    expect(result.passed).not.toContain('lower')
    expect(result.passed).not.toContain('upper')
    expect(result.passed).not.toContain('number')
    expect(result.passed).not.toContain('symbol')
  })

  it('counts Vietnamese letters with diacritics as lower and upper case', () => {
    expect(check('Mậtkhẩu1!').passed).toEqual(['length', 'lower', 'upper', 'number', 'symbol'])
    expect(check('mậtkhẩu').passed).toContain('lower')
    expect(check('mậtkhẩu').passed).not.toContain('upper')
    expect(check('MẬTKHẨU').passed).toContain('upper')
    expect(check('MẬTKHẨU').passed).not.toContain('lower')
  })

  it('reads a decomposed diacritic like the composed one', () => {
    const decomposed = 'Mậtkhảu1!'
    expect(check(decomposed).passed).toEqual(['length', 'lower', 'upper', 'number', 'symbol'])
  })

  it('an accent mark alone is not a symbol, punctuation is', () => {
    expect(check('abcdefgh').passed).not.toContain('symbol')
    expect(check('abcdefg!').passed).toContain('symbol')
  })

  it('score is passed minus one, at most 4', () => {
    expect(check('aaaaaaaa').score).toBe(1)
    expect(check('Aaaaaaaa').score).toBe(2)
    expect(check('Aaaaaaa1').score).toBe(3)
    expect(check('Aaaaaa1!').score).toBe(4)
  })

  it('never goes above 1 while the length rule fails', () => {
    expect(check('Aa1!').passed).toEqual(['lower', 'upper', 'number', 'symbol'])
    expect(check('Aa1!').score).toBe(1)
  })

  it('one passed rule is still the lowest level, never negative', () => {
    expect(check('a').score).toBe(0)
    expect(check('123').score).toBe(0)
  })

  it('runs custom rules', () => {
    const only = [{ id: 'x', test: (v: string) => v.includes('x') }]
    expect(checkPassword('x', only)).toEqual({ passed: ['x'], score: 0 })
  })
})

describe('passwordLevel', () => {
  it('is 0 for an empty value, else 1 to 4', () => {
    expect(passwordLevel('', 0)).toBe(0)
    expect(passwordLevel('a', 0)).toBe(1)
    expect(passwordLevel('a', 3)).toBe(3)
    expect(passwordLevel('a', 4)).toBe(4)
  })
})
