import { readFileSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import { calendarEvent, googleCalendarUrl, icsDataUrl, icsEscape, icsFold, icsText, outlookCalendarUrl, type CalendarInput } from '../src/calendar-event.ts'

type Fixture = { name: string; input: CalendarInput; google: string; outlook: string | null; ics: string }
// The PHP helper reads the same file (packages/blade/tests/CalendarTest.php).
const fixtures: Fixture[] = JSON.parse(readFileSync(path.resolve(import.meta.dirname, '../../contracts/fixtures/add-to-calendar.json'), 'utf8'))

const event = (input: Partial<CalendarInput> & Pick<CalendarInput, 'start'>) => calendarEvent({ title: 'Mass', ...input })!

describe('the shared fixtures', () => {
  it.each(fixtures.map((f) => [f.name, f] as const))('%s: links and file are as written', (_name, f) => {
    const e = calendarEvent(f.input)!
    expect(googleCalendarUrl(e)).toBe(f.google)
    expect(outlookCalendarUrl(e)).toBe(f.outlook)
    expect(icsText(e)).toBe(f.ics)
  })
})

describe('times', () => {
  it('turns a start with an offset into UTC', () => {
    expect(event({ start: '2026-12-24T23:30:00+07:00' })).toMatchObject({ kind: 'utc', allDay: false, start: '20261224T163000Z', end: '20261224T173000Z' })
    expect(event({ start: '2026-12-24T23:30:00Z' }).start).toBe('20261224T233000Z')
    expect(event({ start: '2026-12-24T23:30+0700' }).start).toBe('20261224T163000Z')
    expect(event({ start: '2026-12-24T01:00:00+07:00' }).start).toBe('20261223T180000Z')
  })

  it('keeps a start with no offset as floating local time', () => {
    expect(event({ start: '2026-12-24T23:30:00' })).toMatchObject({ kind: 'floating', start: '20261224T233000', end: '20261225T003000' })
  })

  it('treats a date alone as all-day, with the next day as the exclusive end', () => {
    expect(event({ start: '2026-12-31' })).toMatchObject({ kind: 'date', allDay: true, start: '20261231', end: '20270101' })
    expect(event({ start: '2026-02-27', end: '2026-02-28' }).end).toBe('20260301')
    expect(event({ start: '2026-12-31', end: '2026-12-01' }).end).toBe('20270101')
  })

  it('reads an end with no offset in the offset of the start, and ignores one on a floating start', () => {
    expect(event({ start: '2026-06-01T10:00:00+07:00', end: '2026-06-01T12:00:00' }).end).toBe('20260601T050000Z')
    expect(event({ start: '2026-06-01T10:00:00', end: '2026-06-01T12:00:00+09:00' }).end).toBe('20260601T120000')
  })

  it('gives an hour when the end is missing or not after the start', () => {
    expect(event({ start: '2026-06-01T10:00:00Z', end: '2026-06-01T09:00:00Z' }).end).toBe('20260601T110000Z')
    expect(event({ start: '2026-06-01T10:00:00Z', end: 'soon' }).end).toBe('20260601T110000Z')
  })

  it('refuses a missing title and a start that is not a date', () => {
    expect(calendarEvent({ title: '', start: '2026-12-24' })).toBeNull()
    expect(calendarEvent({ title: 'Mass', start: '24/12/2026' })).toBeNull()
    expect(calendarEvent({ title: 'Mass', start: '2026-02-30' })).toBeNull()
    expect(calendarEvent({ title: 'Mass', start: '2026-12-24T25:00:00' })).toBeNull()
  })

  it('ends a repetition at the end of the last day, in the offset of the start', () => {
    expect(event({ start: '2026-12-06T07:00:00+07:00', repeat: 'weekly', until: '2026-12-27' }).until).toBe('20261227T165959Z')
    expect(event({ start: '2026-12-06T07:00:00', repeat: 'weekly', until: '2026-12-27' }).until).toBe('20261227T235959')
    expect(event({ start: '2026-12-06', repeat: 'weekly', until: '2026-12-27' }).until).toBe('20261227')
    expect(event({ start: '2026-12-06', until: '2026-12-27' }).until).toBe('')
  })
})

describe('links', () => {
  it('builds the Google link with the optional parts left out', () => {
    expect(googleCalendarUrl(event({ start: '2026-12-27' }))).toBe('https://calendar.google.com/calendar/render?action=TEMPLATE&text=Mass&dates=20261227/20261228')
  })

  it('appends the url to the description', () => {
    const e = event({ start: '2026-12-27', description: 'Bring a candle', url: 'https://example.com/mass' })
    expect(e.description).toBe('Bring a candle\nhttps://example.com/mass')
  })

  it('gives no Outlook link for a repeating event and marks all-day', () => {
    expect(outlookCalendarUrl(event({ start: '2026-12-27', repeat: 'daily' }))).toBeNull()
    expect(outlookCalendarUrl(event({ start: '2026-12-27' }))).toContain('&allday=true')
    expect(outlookCalendarUrl(event({ start: '2026-12-27T10:00:00Z' }))).not.toContain('allday')
  })

  it('percent-encodes like PHP rawurlencode', () => {
    expect(googleCalendarUrl(event({ start: '2026-12-27', title: "It's (a) test*!" }))).toContain('text=It%27s%20%28a%29%20test%2A%21')
  })
})

describe('the .ics file', () => {
  it('uses CRLF and ends with one', () => {
    const text = icsText(event({ start: '2026-12-24T23:30:00+07:00' }))
    expect(text.endsWith('END:VCALENDAR\r\n')).toBe(true)
    expect(text.replace(/\r\n/g, '')).not.toMatch(/[\r\n]/)
  })

  it('escapes backslash, semicolon, comma and line breaks', () => {
    expect(icsEscape('a\\b;c,d\ne\r\nf')).toBe('a\\\\b\\;c\\,d\\ne\\nf')
  })

  it('folds at 75 octets, never inside a UTF-8 sequence, and unfolds to the original line', () => {
    const line = `DESCRIPTION:${'Thánh lễ Giáng Sinh đêm '.repeat(12)}`
    const folded = icsFold(line)
    const physical = folded.split('\r\n')
    expect(physical.length).toBeGreaterThan(2)
    for (const part of physical) expect(new TextEncoder().encode(part).length).toBeLessThanOrEqual(75)
    expect(physical.slice(1).every((p) => p.startsWith(' '))).toBe(true)
    expect(physical.join('').replace(/ /g, '')).toBe(line.replace(/ /g, ''))
    // Unfolding (drop CRLF and the one space) restores the line, and the bytes stay valid UTF-8.
    expect(folded.replace(/\r\n /g, '')).toBe(line)
    expect(icsFold('SHORT:line')).toBe('SHORT:line')
  })

  it('has a stable UID and a DTSTAMP equal to the start in UTC', () => {
    const a = icsText(event({ start: '2026-12-24T23:30:00+07:00' }))
    expect(icsText(event({ start: '2026-12-24T23:30:00+07:00' }))).toBe(a)
    expect(a).toMatch(/UID:[0-9a-f]{16}@ispa-element/)
    expect(a).toContain('DTSTAMP:20261224T163000Z\r\nDTSTART:20261224T163000Z')
    expect(icsText(event({ start: '2026-12-24T23:30:00+07:00', title: 'Other' }))).not.toBe(a)
    expect(icsText(event({ start: '2026-12-24' }))).toContain('DTSTAMP:20261224T000000Z')
  })

  it('writes the rule and a data link', () => {
    const e = event({ start: '2026-12-06T07:00:00+07:00', repeat: 'weekly', until: '2026-12-27' })
    expect(icsText(e)).toContain('RRULE:FREQ=WEEKLY;UNTIL=20261227T165959Z\r\n')
    expect(icsDataUrl(e).startsWith('data:text/calendar;charset=utf-8,BEGIN%3AVCALENDAR%0D%0A')).toBe(true)
  })
})

describe('a title cut inside an emoji', () => {
  it('still gives links', () => {
    const event = calendarEvent({ title: 'Party \ud83c', start: '2026-03-01' })!
    expect(() => googleCalendarUrl(event)).not.toThrow()
    expect(event.title).toBe('Party \ufffd')
  })
})
