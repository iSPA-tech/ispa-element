/**
 * The month view of `calendar`: which 42 dates a month shows and which events fall on each. Dates are read as written
 * (`YYYY-MM-DD`, with no timezone conversion) and handled with UTC arithmetic, so the result never depends on the
 * visitor's zone. The Blade package has a PHP port (`IspaTech\Element\Blade\CalendarMonth`); `packages/contracts/fixtures/calendar.json`
 * holds the cases both read.
 */

/** An event of the month view. `start` and `end` are `YYYY-MM-DD`, optionally followed by `T` or a space and `HH:MM`. `end` is the last day, inclusive. */
export type MonthEvent = { title: string; start: string; end?: string; href?: string; color?: string }

const pad = (n: number, width = 2) => String(n).padStart(width, '0')
const MONTH = /^(\d{4})-(\d{2})$/
const DATE = /^(\d{4})-(\d{2})-(\d{2})/
const TIME = /^\d{4}-\d{2}-\d{2}[T ](\d{2}):(\d{2})/

/** The real date of the machine as `YYYY-MM-DD`. */
export function todayKey(now: Date = new Date()): string {
  return `${pad(now.getFullYear(), 4)}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`
}

/** `[year, month]` of a `YYYY-MM` text, or null. */
function readMonth(text: string): [number, number] | null {
  const m = MONTH.exec((text ?? '').trim())
  if (!m) return null
  const month = Number(m[2])
  return month >= 1 && month <= 12 ? [Number(m[1]), month] : null
}

/** The `YYYY-MM-DD` at the start of a text when it names a real day, else an empty string. */
function dayOf(text: string | undefined): string {
  const m = DATE.exec((text ?? '').trim())
  if (!m) return ''
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])]
  if (mo < 1 || mo > 12 || d < 1 || d > new Date(Date.UTC(y, mo, 0)).getUTCDate()) return ''
  return `${m[1]}-${m[2]}-${m[3]}`
}

const fallback = (today: string): [number, number] => readMonth(today.slice(0, 7)) ?? readMonth(todayKey().slice(0, 7))!
const key = (ms: number) => {
  const t = new Date(ms)
  return `${pad(t.getUTCFullYear(), 4)}-${pad(t.getUTCMonth() + 1)}-${pad(t.getUTCDate())}`
}

/**
 * The 42 dates (six weeks) that show `month` (`YYYY-MM`), from the `weekStart` day (0 Sunday to 6 Saturday, default 1) on or
 * before the 1st. A month that is not one falls back to the month of `today` (default: the real date).
 */
export function monthGrid(month: string, weekStart = 1, today: string = todayKey()): string[] {
  const [year, m] = readMonth(month) ?? fallback(today)
  const start = Number.isInteger(weekStart) ? ((weekStart % 7) + 7) % 7 : 1
  const first = Date.UTC(year, m - 1, 1)
  const back = (new Date(first).getUTCDay() - start + 7) % 7
  return Array.from({ length: 42 }, (_, i) => key(first + (i - back) * 86400000))
}

/** `month` moved by `delta` months, as `YYYY-MM`. A month that is not one counts from the month of `today`. */
export function shiftMonth(month: string, delta: number, today: string = todayKey()): string {
  const [year, m] = readMonth(month) ?? fallback(today)
  const total = year * 12 + (m - 1) + Math.trunc(delta)
  const y = Math.floor(total / 12)
  return `${pad(y, 4)}-${pad(total - y * 12 + 1)}`
}

/** `HH:MM` when the start has a valid time, else an empty string. */
export function eventTime(event: Pick<MonthEvent, 'start'>): string {
  const m = TIME.exec((event.start ?? '').trim())
  return m && Number(m[1]) <= 23 && Number(m[2]) <= 59 && dayOf(event.start) ? `${m[1]}:${m[2]}` : ''
}

/**
 * The events on each of `dates`. An event with an `end` after its start is on every day it covers; one with no title or a
 * start that is not a date is dropped. A day lists all-day events first (no time), then by time, then by title. Days with
 * no event are left out.
 */
export function eventsByDay(events: MonthEvent[], dates: string[]): Record<string, MonthEvent[]> {
  const rows: Array<{ event: MonthEvent; from: string; to: string; time: string; title: string }> = []
  for (const event of events ?? []) {
    const title = typeof event?.title === 'string' ? event.title.trim() : ''
    const from = dayOf(event?.start)
    if (!title || !from) continue
    const last = dayOf(event.end)
    rows.push({ event, from, to: last > from ? last : from, time: eventTime(event), title })
  }
  const out: Record<string, MonthEvent[]> = {}
  for (const date of dates) {
    const hits = rows.filter((r) => r.from <= date && date <= r.to)
    if (!hits.length) continue
    hits.sort((a, b) => (a.time === b.time ? (a.title === b.title ? 0 : a.title < b.title ? -1 : 1) : a.time < b.time ? -1 : 1))
    out[date] = hits.map((r) => r.event)
  }
  return out
}
