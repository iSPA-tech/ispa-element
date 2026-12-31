/**
 * Calendar days as `YYYY-MM-DD` text. A day has no time and no time zone: the arithmetic runs in UTC, where every
 * day has 24 hours, so a change to summer time cannot move a date.
 */
export type Day = string

let clock: () => Date = () => new Date()
/** Tests replace the clock; `setClock()` restores the real one. */
export const setClock = (next: () => Date = () => new Date()) => void (clock = next)
export const now = () => clock()

const pad = (n: number) => String(n).padStart(2, '0')

/** Today where the person is: the local calendar date of the clock, not the UTC one. */
export const today = (): Day => localDay(clock())
const localDay = (d: Date): Day => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`

const toUtc = (day: Day) => {
  const [y, m, d] = day.split('-').map(Number)
  return Date.UTC(y!, m! - 1, d!)
}
const fromUtc = (time: number): Day => new Date(time).toISOString().slice(0, 10)

export const isDay = (value: unknown): value is Day =>
  typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) && fromUtc(toUtc(value)) === value

export const addDays = (day: Day, days: number): Day => fromUtc(toUtc(day) + days * 86_400_000)
export const daysBetween = (from: Day, to: Day) => Math.round((toUtc(to) - toUtc(from)) / 86_400_000)

/** The one way the application writes a date, in words and in the date fields. */
export const DAY_FORMAT = 'D MMM YYYY'
export const formatDay = (day: Day) =>
  new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }).format(toUtc(day))

/** An instant, such as in the activity list: the local date of the person and the time. */
export function formatMoment(at: string) {
  const d = new Date(at)
  return `${formatDay(localDay(d))}, ${pad(d.getHours())}:${pad(d.getMinutes())}`
}

/** `31/12/2026`, `31.12.2026` or `31-12-26`, as people type it: day, month, year. `null` for anything else. */
export function dayFromNumbers(text: string): Day | null {
  const [, d, m, y] = /^\s*(\d{1,2})[/.-](\d{1,2})[/.-](\d{4}|\d{2})\s*$/.exec(text) ?? []
  if (!d || !m || !y) return null
  const day = `${y.length === 2 ? `20${y}` : y}-${m.padStart(2, '0')}-${d.padStart(2, '0')}`
  return isDay(day) ? day : null
}

/** The library's date picker works with a `Date`: midnight of the day where the person is. */
export function dateOf(day: Day): Date {
  const [y, m, d] = day.split('-').map(Number)
  return new Date(y!, m! - 1, d!)
}
export const dayOf = localDay
