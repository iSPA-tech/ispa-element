import { describe, expect, it } from 'vitest'
import { activeCell, sanitizeOtp } from '../src/index.ts'

describe('sanitizeOtp', () => {
  it('strips spaces and dashes', () => {
    expect(sanitizeOtp('12 34-56', 6, 'numeric')).toBe('123456')
    expect(sanitizeOtp(' 1\t2\n3 ', 6, 'numeric')).toBe('123')
  })
  it('truncates extra length', () => {
    expect(sanitizeOtp('1234567890', 6, 'numeric')).toBe('123456')
    expect(sanitizeOtp('12', 0, 'numeric')).toBe('')
  })
  it('numeric drops letters and other marks', () => {
    expect(sanitizeOtp('a1b2-c3 ٣४', 6, 'numeric')).toBe('123')
  })
  it('alphanumeric keeps letters, upper-cases and drops marks', () => {
    expect(sanitizeOtp('ab-12 cd!', 6, 'alphanumeric')).toBe('AB12CD')
  })
  it('junk input gives an empty string', () => {
    expect(sanitizeOtp(undefined as unknown as string, 6, 'numeric')).toBe('')
    expect(sanitizeOtp('x', Number.NaN, 'numeric')).toBe('')
  })
})

describe('activeCell', () => {
  it('is the next empty cell, clamped to the last one', () => {
    expect(activeCell('', 6)).toBe(0)
    expect(activeCell('123', 6)).toBe(3)
    expect(activeCell('123456', 6)).toBe(5)
    expect(activeCell('1234567', 6)).toBe(5)
    expect(activeCell('', 0)).toBe(0)
  })
})
