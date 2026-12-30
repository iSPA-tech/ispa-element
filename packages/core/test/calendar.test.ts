import { describe, expect, it } from 'vitest'
import { addMonths, awaitsOtherEnd, formatDate, monthGrid, monthNames, moveDay, movePanelFocus, parseDate, secondOfDay, weekdayNames, weekStartOf } from '../src/index.ts'

const d = (y: number, m: number, day: number) => new Date(y, m - 1, day)
const key = (k: string, init: KeyboardEventInit = {}) => new KeyboardEvent('keydown', { key: k, ...init })

describe('awaitsOtherEnd', () => {
  const day = (n: number) => new Date(2030, 2, n)
  const time = (hours: number, date = 1) => new Date(2030, 2, date, hours)
  it('is true for a typed end out of order with the old value of the other end', () => {
    const old = [day(10), day(20)] as const
    expect(awaitsOtherEnd([day(25), day(20)], old, 0)).toBe(true)
    expect(awaitsOtherEnd([day(10), day(5)], old, 1)).toBe(true)
    expect(awaitsOtherEnd([day(15), day(20)], old, 0)).toBe(false)
    expect(awaitsOtherEnd([day(20), day(20)], old, 0)).toBe(false)
  })
  it('is false when the other end is new too, is missing or had no value', () => {
    expect(awaitsOtherEnd([day(25), day(22)], [day(10), day(20)], 1)).toBe(false)
    expect(awaitsOtherEnd([day(25), null], [day(10), null], 0)).toBe(false)
    expect(awaitsOtherEnd([day(25), day(20)], [null, null], 0)).toBe(false)
  })
  it('compares two times by the time of day', () => {
    const old = [time(8, 3), time(10, 3)] as const
    expect(awaitsOtherEnd([time(14), time(10, 3)], old, 0, secondOfDay)).toBe(true)
    expect(awaitsOtherEnd([time(9, 5), time(10, 3)], old, 0, secondOfDay)).toBe(false)
    expect(secondOfDay(new Date(2030, 0, 1, 1, 2, 3))).toBe(3723)
  })
})

describe('calendar', () => {
  it('monthGrid has six weeks and starts on the week start', () => {
    const grid = monthGrid(2026, 12, 1)
    expect(grid).toHaveLength(42)
    expect(grid[0]).toEqual(d(2026, 11, 30)) // Monday before 1 December 2026 (a Tuesday)
    expect(monthGrid(2026, 12, 0)[0]).toEqual(d(2026, 11, 29)) // Sunday start
  })

  it('moveDay steps by day and week, month and year', () => {
    const from = d(2026, 12, 14)
    expect(moveDay(key('ArrowRight'), from, 1)).toEqual(d(2026, 12, 15))
    expect(moveDay(key('ArrowLeft'), from, 1)).toEqual(d(2026, 12, 13))
    expect(moveDay(key('ArrowDown'), from, 1)).toEqual(d(2026, 12, 21))
    expect(moveDay(key('ArrowUp'), from, 1)).toEqual(d(2026, 12, 7))
    expect(moveDay(key('PageUp'), from, 1)).toEqual(d(2026, 11, 14))
    expect(moveDay(key('PageDown'), from, 1)).toEqual(d(2027, 1, 14))
    expect(moveDay(key('PageUp', { shiftKey: true }), from, 1)).toEqual(d(2025, 12, 14))
    expect(moveDay(key('Home'), from, 1)).toEqual(d(2026, 12, 14)) // a Monday already
    expect(moveDay(key('End'), from, 1)).toEqual(d(2026, 12, 20))
    expect(moveDay(key('x'), from, 1)).toBeNull()
  })

  it('addMonths clamps to the end of a short month', () => {
    expect(addMonths(d(2026, 3, 31), -1)).toEqual(d(2026, 2, 28))
    expect(addMonths(d(2024, 1, 31), 1)).toEqual(d(2024, 2, 29))
  })

  it('formats and parses with dayjs tokens', () => {
    const at = new Date(2026, 11, 4, 15, 7, 9)
    expect(formatDate(at, 'YYYY-MM-DD HH:mm:ss')).toBe('2026-12-04 15:07:09')
    expect(formatDate(at, 'D/M/YY h:mm A')).toBe('4/12/26 3:07 PM')
    expect(formatDate(at, 'YYYY-[Q]Q')).toBe('2026-Q4')
    expect(parseDate('2026-12-04 15:07:09', 'YYYY-MM-DD HH:mm:ss')).toEqual(at)
    expect(parseDate('04/12/2026', 'DD/MM/YYYY')).toEqual(d(2026, 12, 4))
    expect(parseDate('2026-02-31', 'YYYY-MM-DD')).toBeNull()
    expect(parseDate('soon', 'YYYY-MM-DD')).toBeNull()
    // A time that does not exist is refused, not rolled over.
    for (const [text, format] of [['10:99', 'HH:mm'], ['10:30:75', 'HH:mm:ss'], ['24:00', 'HH:mm'], ['13:00 PM', 'hh:mm A']] as const) expect(parseDate(text, format), text).toBeNull()
    expect(parseDate('12:05 AM', 'hh:mm A', d(2026, 12, 4))).toEqual(new Date(2026, 11, 4, 0, 5))
  })

  // Both locales of the library, and some whose names have a point, a digit, an accent or letters that change with the case.
  it.each(['en-US', 'vi-VN', 'fr-FR', 'de-DE', 'tr-TR', 'ja-JP', 'pl-PL'])('%s: every month name that formatDate writes is read back, in any case', (locale) => {
    for (const format of ['D MMM YYYY', 'DD MMMM YYYY', 'MMMM D, YYYY', 'MMM YYYY', 'D [ngày] MMMM, YYYY HH:mm'])
      for (let month = 1; month <= 12; month++) {
        const day = new Date(2026, month - 1, /D/.test(format) ? 28 : 1)
        const text = formatDate(day, format, locale)
        for (const typed of [text, text.toLocaleUpperCase(locale), text.toLocaleLowerCase(locale), text.normalize('NFD')])
          expect(parseDate(typed, format, undefined, locale), `${typed} in ${format}`).toEqual(day)
      }
  })

  it('a month name is read only as it is written: whole, in its locale, and on a day that exists', () => {
    const read = (text: string, format = 'D MMM YYYY', locale = 'en-US') => parseDate(text, format, undefined, locale)
    expect(read('16 jan 2026')).toEqual(d(2026, 1, 16))
    for (const text of ['16 Ja 2026', '16 January 2026', '16 01 2026', '16 thg 1 2026', '31 Feb 2027', '29 Feb 2027', '16 Jan 26', '16 Jan']) expect(read(text), text).toBeNull()
    expect(read('29 Feb 2028')).toEqual(d(2028, 2, 29))
    expect(read('16 Jan 2026', 'D MMM YYYY', 'vi-VN')).toBeNull()
    expect(read('1 tháng 12 2026', 'D MMMM YYYY', 'vi-VN')).toEqual(d(2026, 12, 1))
  })

  it('a text that two dates fit is no date', () => {
    expect(parseDate('111 2026', 'DM YYYY')).toBeNull() // 1 November or 11 January
    expect(parseDate('3112 2026', 'DM YYYY')).toEqual(d(2026, 12, 31))
    expect(parseDate('02/01/2026 (Feb)', 'DD/MM/YYYY (MMM)')).toBeNull()
    expect(parseDate('02/01/2026 (Jan)', 'DD/MM/YYYY (MMM)')).toEqual(d(2026, 1, 2))
    expect(parseDate('tháng 112 2026', 'MMMMD YYYY', undefined, 'vi-VN')).toBeNull() // 12 January or 2 November
  })

  it('GGGG is the year the ISO week belongs to', () => {
    expect(formatDate(d(2025, 12, 29), 'GGGG-[W]WW')).toBe('2026-W01')
    expect(formatDate(d(2027, 1, 1), 'GGGG-[W]WW')).toBe('2026-W53')
    expect(formatDate(d(2026, 12, 14), 'GGGG-[W]WW')).toBe('2026-W51')
  })

  it('movePanelFocus goes from stop to stop, one for each grid and column, and says when there is no other', () => {
    document.body.innerHTML = `<div id="panel">
      <button id="a"></button><button tabindex="-1"></button><button hidden></button>
      <div role="grid"><i tabindex="-1"></i><i id="day" tabindex="0"></i></div>
      <div role="listbox"><i id="moved" tabindex="-1"></i><i id="hour" tabindex="0"></i></div>
      <button disabled></button><button id="ok"></button></div>`
    const panel = document.getElementById('panel')!
    const at = () => document.activeElement!.id
    expect(movePanelFocus(panel)).toBe(false)
    document.getElementById('a')!.focus()
    const seen: string[] = []
    while (movePanelFocus(panel)) seen.push(at())
    expect(seen).toEqual(['day', 'hour', 'ok'])
    // The arrows moved off the column's own stop: Tab still leaves the column.
    document.getElementById('moved')!.focus()
    expect(movePanelFocus(panel)).toBe(true)
    expect(at()).toBe('ok')
    document.getElementById('hour')!.focus()
    expect(movePanelFocus(panel, true) && at()).toBe('day')
    expect(movePanelFocus(panel, true) && at()).toBe('a')
    expect(movePanelFocus(panel, true)).toBe(false)
    document.body.innerHTML = ''
  })

  it('names come from Intl', () => {
    expect(monthNames('vi-VN')[11]).toBe(new Intl.DateTimeFormat('vi-VN', { month: 'long' }).format(d(2026, 12, 1)))
    expect(weekdayNames('vi-VN', 1)).toHaveLength(7)
    expect(weekdayNames('vi-VN', 1)[0]).toBe(new Intl.DateTimeFormat('vi-VN', { weekday: 'short' }).format(d(2026, 12, 14)))
    expect(weekStartOf('vi-VN')).toBe(1)
    expect(weekStartOf('en-US')).toBe(0)
  })
})
