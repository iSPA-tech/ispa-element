import { describe, expect, it } from 'vitest'
import { parseNumberText, plainNumber, settledNumber, stepNumber, toNumberValue, typedNumber } from '../src/input-number.ts'

const open = { min: -Infinity, max: Infinity, precision: null }

describe('number field arithmetic', () => {
  it('reads a number from a value or a text, and nothing from half a number', () => {
    expect([toNumberValue('12'), toNumberValue(''), toNumberValue('x'), toNumberValue(Infinity)]).toEqual([12, null, null, null])
    expect(['-', '.', '-.', 'abc', ' '].map((t) => parseNumberText(t))).toEqual([null, null, null, null, null])
    expect(parseNumberText('2,000 đ', (t) => t.replace(/[^\d.-]/g, ''))).toBe(2000)
    expect(plainNumber(1, 2)).toBe('1.00')
  })

  it('reports typed text only when it is in range, and empty as null', () => {
    const limits = { min: 10, max: 20, precision: 2 }
    expect([typedNumber('1', limits), typedNumber('25', limits), typedNumber('15.129', limits), typedNumber('', limits)]).toEqual([undefined, undefined, 15.13, null])
  })

  it('settles by clamping, and goes back on unreadable text', () => {
    const limits = { min: 0, max: 10, precision: 2 }
    expect([settledNumber('250', 3, limits), settledNumber('-4', 3, limits), settledNumber('abc', 3, limits), settledNumber('', 3, limits)]).toEqual([10, 0, 3, null])
    expect(settledNumber('0.0000001', null, limits)).toBe(0)
  })

  it('steps without binary noise, from empty onto the minimum, and stops at the ends', () => {
    expect(stepNumber(0.1, 1, 0.2, 1, open).value).toBe(0.3)
    expect(stepNumber(null, 1, 1, 1, { ...open, min: 3 }).value).toBe(3)
    expect(stepNumber(null, -1, 1, 1, open).value).toBe(-1)
    expect(stepNumber(18, 1, '5', 10, { ...open, max: 20 })).toEqual({ value: 20, offset: 50 })
  })
})
