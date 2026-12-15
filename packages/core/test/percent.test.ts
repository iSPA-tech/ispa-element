import { describe, expect, it } from 'vitest'
import { clampPercent } from '../src/percent.ts'

describe('clampPercent', () => {
  it('keeps a value in 0..100', () => {
    expect(clampPercent(0)).toBe(0)
    expect(clampPercent(37)).toBe(37)
    expect(clampPercent(100)).toBe(100)
  })

  it('clamps a value outside the range', () => {
    expect(clampPercent(-20)).toBe(0)
    expect(clampPercent(250)).toBe(100)
    expect(clampPercent(Infinity)).toBe(50)
  })

  it('falls back to 50 for anything that is not a number', () => {
    for (const bad of [NaN, undefined, null, '', 'abc', {}, [], true]) expect(clampPercent(bad)).toBe(50)
  })

  it('reads a numeric string, as a Blade attribute gives one', () => {
    expect(clampPercent('30')).toBe(30)
    expect(clampPercent(' 120 ')).toBe(100)
  })

  it('takes another fallback', () => {
    expect(clampPercent('x', 0)).toBe(0)
  })
})
