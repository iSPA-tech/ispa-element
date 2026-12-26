import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { countdownParts, countdownTarget, countdownWords, startCountdown } from '../src/countdown.ts'

const ALL = ['days', 'hours', 'minutes', 'seconds'] as const
const DAY = 86_400_000

describe('countdownParts', () => {
  it('splits the time left into the listed units', () => {
    const now = 1_000_000
    const r = countdownParts(now + 2 * DAY + 3 * 3_600_000 + 4 * 60_000 + 5_000, now, [...ALL])
    expect(r).toEqual({ done: false, parts: { days: 2, hours: 3, minutes: 4, seconds: 5 } })
  })

  it('gives the remainder to the largest listed unit', () => {
    const now = 0
    const r = countdownParts(2 * DAY + 3 * 3_600_000, now, ['hours', 'minutes'])
    expect(r.parts).toEqual({ hours: 51, minutes: 0 })
  })

  it('ignores the order of the list', () => {
    expect(countdownParts(90_000, 0, ['seconds', 'minutes']).parts).toEqual({ minutes: 1, seconds: 30 })
  })

  it('is done with every part 0 when the target is now or in the past', () => {
    expect(countdownParts(100, 100, [...ALL])).toEqual({ done: true, parts: { days: 0, hours: 0, minutes: 0, seconds: 0 } })
    expect(countdownParts(0, 5_000, ['minutes']).parts).toEqual({ minutes: 0 })
  })

  it('is done for a target that is not a finite number', () => {
    for (const bad of [Number.NaN, Infinity, -Infinity]) {
      const r = countdownParts(bad, 0, [...ALL])
      expect(r.done).toBe(true)
      expect(Object.values(r.parts)).toEqual([0, 0, 0, 0])
    }
  })

  it('never returns a negative number or NaN', () => {
    for (const target of [-5e12, -1, 0, 1, 999, 1_000, 1e15]) {
      const r = countdownParts(target, 1_000, [...ALL])
      for (const v of Object.values(r.parts)) {
        expect(Number.isFinite(v)).toBe(true)
        expect(v).toBeGreaterThanOrEqual(0)
      }
    }
  })
})

describe('startCountdown', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2027-01-01T00:00:00.400Z'))
  })
  afterEach(() => vi.useRealTimers())

  it('ticks at once, then every second, and stops after the first done', () => {
    const target = Date.now() + 3_000
    const seen: number[] = []
    const dones: boolean[] = []
    startCountdown(target, (r) => (seen.push(r.parts.seconds ?? -1), dones.push(r.done)), ['seconds'])
    expect(seen).toEqual([3])
    vi.advanceTimersByTime(1_000)
    expect(seen).toEqual([3, 2])
    vi.advanceTimersByTime(1_000)
    vi.advanceTimersByTime(1_000)
    expect(seen.at(-1)).toBe(0)
    expect(dones.at(-1)).toBe(true)
    const count = seen.length
    vi.advanceTimersByTime(10_000)
    expect(seen.length).toBe(count)
  })

  it('reports an invalid or past target once, as done', () => {
    const onTick = vi.fn()
    startCountdown(Number.NaN, onTick, ['seconds'])
    startCountdown(Date.now() - 1, onTick, ['seconds'])
    vi.advanceTimersByTime(5_000)
    expect(onTick).toHaveBeenCalledTimes(2)
    expect(onTick.mock.calls.every(([r]) => r.done)).toBe(true)
  })

  it('computes from the clock, so a long pause shows the right time', () => {
    const target = Date.now() + 3 * DAY
    let last = -1
    startCountdown(target, (r) => (last = r.parts.hours ?? -1), ['hours'])
    expect(last).toBe(72)
    // The tab slept: the timers did not run, but the clock moved on by 5 hours.
    vi.setSystemTime(Date.now() + 5 * 3_600_000)
    vi.advanceTimersByTime(1_000)
    expect(last).toBe(66)
  })

  it('returns a cleanup that stops it', () => {
    const onTick = vi.fn()
    const stop = startCountdown(Date.now() + 60_000, onTick, ['seconds'])
    stop()
    vi.advanceTimersByTime(5_000)
    expect(onTick).toHaveBeenCalledTimes(1)
  })

  it('catches up at once when the page becomes visible again', () => {
    const target = Date.now() + 2 * DAY
    let last = -1
    startCountdown(target, (r) => (last = r.parts.days ?? -1), ['days'])
    expect(last).toBe(2)
    vi.setSystemTime(Date.now() + DAY)
    document.dispatchEvent(new Event('visibilitychange'))
    expect(last).toBe(1)
  })
})

describe('countdownTarget', () => {
  it('reads an ISO string with an offset, epoch ms and a Date', () => {
    expect(countdownTarget('2027-01-01T00:00:00+07:00')).toBe(Date.UTC(2026, 11, 31, 17))
    expect(countdownTarget(1_700_000_000_000)).toBe(1_700_000_000_000)
    expect(countdownTarget(new Date(5_000))).toBe(5_000)
  })

  it('gives NaN for anything that is not a time', () => {
    for (const bad of ['', 'soon', 'tomorrow-ish', null, undefined, {}, new Date('x'), Number.NaN]) {
      expect(Number.isNaN(countdownTarget(bad as never))).toBe(true)
    }
  })
})

describe('countdownWords', () => {
  it('names the non-zero parts in words, without the seconds when a larger unit is listed', () => {
    expect(countdownWords({ days: 2, hours: 3, minutes: 0, seconds: 9 }, 'en')).toBe('2 days, 3 hours')
  })

  it('names the smallest unit when everything is 0', () => {
    expect(countdownWords({ hours: 0, minutes: 0 }, 'en')).toBe('0 minutes')
  })

  it('keeps the seconds when they are the only unit', () => {
    expect(countdownWords({ seconds: 42 }, 'en')).toBe('42 seconds')
  })

  it('follows the locale', () => {
    expect(countdownWords({ days: 3 }, 'vi')).toMatch(/3 ngày/)
  })

  it('reads the same in an engine without Intl.ListFormat', () => {
    const own = Intl.ListFormat
    Reflect.deleteProperty(Intl, 'ListFormat')
    try {
      expect(countdownWords({ days: 2, hours: 3 }, 'en')).toBe('2 days, 3 hours')
    } finally {
      Object.defineProperty(Intl, 'ListFormat', { value: own, configurable: true, writable: true })
    }
  })
})

describe('countdownTarget with a string of digits', () => {
  it('reads it as epoch milliseconds, as the Blade view does', () => {
    expect(countdownTarget('1798761600000')).toBe(1798761600000)
  })
})
