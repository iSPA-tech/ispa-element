/**
 * "Add to calendar" links and an iCalendar (RFC 5545) file for one event. Framework-free and string-only: the Vue adapter
 * calls it in the browser and the Blade package has a PHP port (`IspaTech\Element\Blade\Calendar`) that gives the same links
 * and a byte-identical file for the same input; `packages/contracts/fixtures/add-to-calendar.json` holds the cases both read.
 */

export type CalendarRepeat = 'none' | 'daily' | 'weekly' | 'monthly' | 'yearly'

export type CalendarInput = {
  title: string
  /** An ISO string. With an offset or `Z` it is a moment, without one floating local time, a date alone is all-day. */
  start: string
  /** Same forms. Default: an hour after `start`; for an all-day event the last day (default: the start day). */
  end?: string
  location?: string
  description?: string
  /** Appended to the description. */
  url?: string
  repeat?: CalendarRepeat
  /** The last day of the repetition. */
  until?: string
}

/** A normalised event. The stamps are compact: `20261224` (a date), `20261224T163000Z` (a moment in UTC) or `20261224T233000` (floating). */
export type CalendarEvent = {
  title: string
  allDay: boolean
  kind: 'date' | 'utc' | 'floating'
  start: string
  /** For an all-day event the day after the last day (exclusive, as the file wants it). */
  end: string
  location: string
  description: string
  repeat: CalendarRepeat
  /** The compact stamp that ends the repetition, or an empty string. */
  until: string
}

type Parsed = { y: number; m: number; d: number; hour: number; minute: number; second: number; hasTime: boolean; offset: number | null }

const PATTERN = /^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2})(?::(\d{2})(?:\.\d+)?)?(Z|[+-]\d{2}:?\d{2})?)?$/i
const DAY = 86400

/** Read an ISO date or date-time; null when it is not one or names a day that does not exist. */
function parse(text: string | undefined): Parsed | null {
  const m = PATTERN.exec((text ?? '').trim())
  if (!m) return null
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])]
  const hasTime = m[4] !== undefined
  const [hour, minute, second] = [Number(m[4] ?? 0), Number(m[5] ?? 0), Number(m[6] ?? 0)]
  if (mo < 1 || mo > 12 || d < 1 || hour > 23 || minute > 59 || second > 59) return null
  if (d > new Date(Date.UTC(y, mo, 0)).getUTCDate()) return null
  let offset: number | null = null
  if (m[7]) {
    if (m[7].toUpperCase() === 'Z') offset = 0
    else {
      const digits = m[7].replace(':', '')
      offset = (digits[0] === '-' ? -1 : 1) * (Number(digits.slice(1, 3)) * 3600 + Number(digits.slice(3, 5)) * 60)
    }
  }
  return { y, m: mo, d, hour, minute, second, hasTime, offset }
}

/** Seconds since 1970 as if the fields were UTC. The offset is applied by the caller. */
const clock = (p: Parsed, time = true) => Date.UTC(p.y, p.m - 1, p.d, time ? p.hour : 0, time ? p.minute : 0, time ? p.second : 0) / 1000

const pad = (n: number, width = 2) => String(n).padStart(width, '0')
function stamp(seconds: number, part: 'date' | 'time', zulu: boolean): string {
  const t = new Date(seconds * 1000)
  const date = `${pad(t.getUTCFullYear(), 4)}${pad(t.getUTCMonth() + 1)}${pad(t.getUTCDate())}`
  if (part === 'date') return date
  return `${date}T${pad(t.getUTCHours())}${pad(t.getUTCMinutes())}${pad(t.getUTCSeconds())}${zulu ? 'Z' : ''}`
}

const REPEATS: Record<Exclude<CalendarRepeat, 'none'>, string> = { daily: 'DAILY', weekly: 'WEEKLY', monthly: 'MONTHLY', yearly: 'YEARLY' }

const whole = (text: string) => text.replace(/[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/g, '\uFFFD')

/**
 * Normalise the input. Null when there is no title or the start is not an ISO date or date-time.
 * - A start with an offset or `Z` is a moment: the stamps are in UTC. A start with no offset is floating local time,
 *   written as it is. A date alone is all-day.
 * - The end follows the start: with a moment, an end with no offset is read in the offset of the start; with floating
 *   time an offset in the end is ignored. An end before the start, or none, gives one hour. For an all-day event `end`
 *   is the last day and the stamp is the day after it.
 * - `until` is the last day of the repetition and is inclusive: the end of that day in the offset of the start.
 */
export function calendarEvent(input: CalendarInput): CalendarEvent | null {
  // A title cut inside an emoji leaves half a pair, which `encodeURIComponent` refuses.
  const title = whole((input.title ?? '').trim())
  const s = parse(input.start)
  if (!title || !s) return null
  const e = parse(input.end)
  const repeat: CalendarRepeat = input.repeat && input.repeat in REPEATS ? input.repeat : 'none'
  const u = repeat === 'none' ? null : parse(input.until)
  const url = (input.url ?? '').trim()
  const description = [(input.description ?? '').trim(), url].filter(Boolean).join('\n')
  const base = { title, location: whole((input.location ?? '').trim()), description: whole(description), repeat }

  if (!s.hasTime) {
    const first = clock(s)
    const last = e ? Math.max(clock(e, false), first) : first
    return { ...base, allDay: true, kind: 'date', start: stamp(first, 'date', false), end: stamp(last + DAY, 'date', false), until: u ? stamp(clock(u, false), 'date', false) : '' }
  }
  const fixed = s.offset !== null
  const shift = s.offset ?? 0
  const first = clock(s) - shift
  let last = first + 3600
  if (e) {
    const candidate = clock(e, e.hasTime) - (fixed ? (e.hasTime ? (e.offset ?? shift) : shift) : 0)
    if (candidate > first) last = candidate
  }
  const closing = u ? clock(u, false) + DAY - 1 - shift : 0
  return {
    ...base,
    allDay: false,
    kind: fixed ? 'utc' : 'floating',
    start: stamp(first, 'time', fixed),
    end: stamp(last, 'time', fixed),
    until: u ? stamp(closing, 'time', fixed) : '',
  }
}

/** Percent-encode like PHP `rawurlencode`: everything but letters, digits and `-_.~`. */
const enc = (text: string) => encodeURIComponent(text).replace(/[!'()*]/g, (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`)

/** `FREQ=WEEKLY;UNTIL=…` for a repeating event, or an empty string. */
export const calendarRule = (e: CalendarEvent): string => (e.repeat === 'none' ? '' : `FREQ=${REPEATS[e.repeat]}${e.until ? `;UNTIL=${e.until}` : ''}`)

/** The Google Calendar "create event" link. */
export function googleCalendarUrl(e: CalendarEvent): string {
  const query = [`action=TEMPLATE`, `text=${enc(e.title)}`, `dates=${e.start}/${e.end}`]
  if (e.description) query.push(`details=${enc(e.description)}`)
  if (e.location) query.push(`location=${enc(e.location)}`)
  if (e.repeat !== 'none') query.push(`recur=${enc(`RRULE:${calendarRule(e)}`)}`)
  return `https://calendar.google.com/calendar/render?${query.join('&')}`
}

/** `20261224T163000Z` to `2026-12-24T16:30:00Z`; `20261224` to `2026-12-24`. */
const iso = (compact: string) => compact.replace(/^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})(\d{2}))?(Z?)$/, (_all, y, mo, d, h, mi, s, z) => (h === undefined ? `${y}-${mo}-${d}` : `${y}-${mo}-${d}T${h}:${mi}:${s}${z}`))

/** The Outlook.com "new event" link. Null for a repeating event: that link cannot repeat. */
export function outlookCalendarUrl(e: CalendarEvent): string | null {
  if (e.repeat !== 'none') return null
  const query = ['path=%2Fcalendar%2Faction%2Fcompose', 'rru=addevent', `subject=${enc(e.title)}`, `startdt=${enc(iso(e.start))}`, `enddt=${enc(iso(e.end))}`]
  if (e.description) query.push(`body=${enc(e.description)}`)
  if (e.location) query.push(`location=${enc(e.location)}`)
  if (e.allDay) query.push('allday=true')
  return `https://outlook.live.com/calendar/0/action/compose?${query.join('&')}`
}

/** 32-bit FNV-1a of the UTF-8 bytes of `text`, as 8 hex digits. */
function fnv(text: string, seed: number): string {
  let h = seed >>> 0
  for (const byte of new TextEncoder().encode(text)) h = Math.imul(h ^ byte, 16777619) >>> 0
  return h.toString(16).padStart(8, '0')
}

/** TEXT values: backslash, semicolon, comma and line breaks are escaped. */
export const icsEscape = (text: string) => text.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r\n|\r|\n/g, '\\n')

/** Fold a content line at 75 octets (the first line) and 74 octets after a leading space. A UTF-8 sequence is never split. */
export function icsFold(line: string): string {
  const encoder = new TextEncoder()
  const lines: string[] = []
  let current = ''
  let size = 0
  for (const char of line) {
    const bytes = encoder.encode(char).length
    if (size + bytes > 75 - (lines.length > 0 ? 1 : 0)) {
      lines.push(current)
      current = ''
      size = 0
    }
    current += char
    size += bytes
  }
  lines.push(current)
  return lines.map((l, i) => (i === 0 ? l : ` ${l}`)).join('\r\n')
}

/**
 * The `.ics` file. CRLF line ends. `DTSTAMP` is the start in UTC (a floating start is written as if it were UTC), so the
 * file for one event never changes. `UID` is a hash of the title and the start, at `ispa-element`.
 */
export function icsText(e: CalendarEvent): string {
  const date = e.kind === 'date'
  const dtstamp = date ? `${e.start}T000000Z` : e.kind === 'utc' ? e.start : `${e.start}Z`
  const key = `${e.title}\n${e.start}`
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//iSPA//Element//EN',
    'CALSCALE:GREGORIAN',
    'BEGIN:VEVENT',
    `UID:${fnv(key, 0x811c9dc5)}${fnv(key, 0x9747b28c)}@ispa-element`,
    `DTSTAMP:${dtstamp}`,
    date ? `DTSTART;VALUE=DATE:${e.start}` : `DTSTART:${e.start}`,
    date ? `DTEND;VALUE=DATE:${e.end}` : `DTEND:${e.end}`,
  ]
  const rule = calendarRule(e)
  if (rule) lines.push(`RRULE:${rule}`)
  lines.push(`SUMMARY:${icsEscape(e.title)}`)
  if (e.description) lines.push(`DESCRIPTION:${icsEscape(e.description)}`)
  if (e.location) lines.push(`LOCATION:${icsEscape(e.location)}`)
  lines.push('END:VEVENT', 'END:VCALENDAR')
  return `${lines.map(icsFold).join('\r\n')}\r\n`
}

/** The file as a `data:` link: it needs no server and works with the `download` attribute. */
export const icsDataUrl = (e: CalendarEvent): string => `data:text/calendar;charset=utf-8,${enc(icsText(e))}`
