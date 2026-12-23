import { describe, expect, it } from 'vitest'
import { relativeTime } from '../src/relative-time.ts'

const NOW = Date.parse('2027-01-01T12:00:00Z')
const MIN = 60_000

describe('relativeTime', () => {
  it('says "now" for the last minute and for a time slightly ahead', () => {
    expect(relativeTime(NOW - 20_000, NOW, 'en')).toBe('now')
    expect(relativeTime(NOW + 5_000, NOW, 'en')).toBe('now')
  })

  it('counts whole minutes, then hours, then days', () => {
    expect(relativeTime(NOW - 2 * MIN - 10_000, NOW, 'en')).toBe('2 minutes ago')
    expect(relativeTime(NOW - 59 * MIN, NOW, 'en')).toBe('59 minutes ago')
    expect(relativeTime(NOW - 3 * 60 * MIN, NOW, 'en')).toBe('3 hours ago')
    expect(relativeTime(NOW - 48 * 60 * MIN, NOW, 'en')).toBe('2 days ago')
  })

  it('accepts an ISO string and a Date', () => {
    expect(relativeTime('2027-01-01T11:58:00Z', NOW, 'en')).toBe('2 minutes ago')
    expect(relativeTime(new Date(NOW - 5 * MIN), NOW, 'en')).toBe('5 minutes ago')
  })

  it('follows the locale', () => {
    expect(relativeTime(NOW - 2 * MIN, NOW, 'vi')).toMatch(/2 phút trước/)
  })

  it('gives an empty string for something that is not a time', () => {
    for (const bad of ['', 'yesterday-ish', null, undefined, Number.NaN, new Date('x')]) {
      expect(relativeTime(bad as never, NOW, 'en')).toBe('')
    }
  })

  it('takes an app locale with an underscore, and does not throw on a bad one', () => {
    expect(relativeTime(NOW - 120_000, NOW, 'en_US')).toBe('2 minutes ago')
    expect(relativeTime(NOW - 120_000, NOW, 'not a locale')).not.toBe('')
  })
})
