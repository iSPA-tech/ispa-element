import { readFileSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import { eventsByDay, eventTime, monthGrid, shiftMonth, type MonthEvent } from '../src/calendar-month.ts'

/** The cases are shared with the PHP twin (`CalendarMonthTest`). */
const fixture = JSON.parse(readFileSync(path.resolve(import.meta.dirname, '../../contracts/fixtures/calendar.json'), 'utf8')) as {
  grids: Array<{ name: string; month: string; weekStart: number; today?: string; first: string; last: string }>
  shifts: Array<{ month: string; delta: number; today?: string; expected: string }>
  times: Array<{ start: string; time: string }>
  events: Array<{ name: string; month: string; weekStart: number; events: MonthEvent[]; expected: Record<string, string[]> }>
}

describe('monthGrid', () => {
  it.each(fixture.grids)('$name', (c) => {
    const grid = monthGrid(c.month, c.weekStart, c.today)
    expect(grid).toHaveLength(42)
    expect([grid[0], grid[41]]).toEqual([c.first, c.last])
  })

  it('has 42 dates for February 2026 and no gaps', () => {
    const grid = monthGrid('2026-02', 1)
    expect(grid).toHaveLength(42)
    expect(new Set(grid).size).toBe(42)
  })

  it('reads a weekStart outside 0 to 6 as the same day of the week', () => {
    expect(monthGrid('2026-02', 7)[0]).toBe('2026-02-01')
    expect(monthGrid('2026-02', 1.5, '2026-02-10')[0]).toBe('2026-01-26')
  })
})

describe('shiftMonth', () => {
  it.each(fixture.shifts)('$month by $delta', (c) => expect(shiftMonth(c.month, c.delta, c.today)).toBe(c.expected))
})

describe('eventTime', () => {
  it.each(fixture.times)('$start', (c) => expect(eventTime({ start: c.start })).toBe(c.time))
})

describe('eventsByDay', () => {
  it.each(fixture.events)('$name', (c) => {
    const out = eventsByDay(c.events, monthGrid(c.month, c.weekStart))
    expect(Object.fromEntries(Object.entries(out).map(([date, list]) => [date, list.map((e) => e.title)]))).toEqual(c.expected)
  })

  it('returns the events it was given, so href and color pass through', () => {
    const event = { title: 'Mass', start: '2026-12-24T23:30', href: '/mass', color: '#81300e' }
    expect(eventsByDay([event], ['2026-12-24'])['2026-12-24']![0]).toBe(event)
  })

  it('handles no events', () => {
    expect(eventsByDay([], monthGrid('2026-02'))).toEqual({})
  })
})
