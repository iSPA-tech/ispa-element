/**
 * Calendar logic for the date and time pickers, on the native `Date` and `Intl`: the month grid, keyboard moves
 * over a grid of days, month and weekday names, and a formatter and parser for the dayjs format tokens the admin
 * uses. Nothing here depends on dayjs.
 */

export type Picker = 'date' | 'week' | 'month' | 'quarter' | 'year'

export const startOfDay = (d: Date): Date => new Date(d.getFullYear(), d.getMonth(), d.getDate())
export const addDays = (d: Date, n: number): Date => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n, d.getHours(), d.getMinutes(), d.getSeconds(), d.getMilliseconds())

/** Move by months, keeping the day of the month when the target month has it and the last day when it does not. */
export function addMonths(d: Date, n: number): Date {
  const total = d.getFullYear() * 12 + d.getMonth() + n
  const year = Math.floor(total / 12)
  const month = total - year * 12
  const last = new Date(year, month + 1, 0).getDate()
  return new Date(year, month, Math.min(d.getDate(), last), d.getHours(), d.getMinutes(), d.getSeconds(), d.getMilliseconds())
}
export const addYears = (d: Date, n: number): Date => addMonths(d, n * 12)

export const isSameDay = (a: Date, b: Date): boolean => a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate()
/** Negative when `a` is the earlier day, zero for the same day. */
export const compareDay = (a: Date, b: Date): number => startOfDay(a).getTime() - startOfDay(b).getTime()
export const quarterOf = (d: Date): number => Math.floor(d.getMonth() / 3) + 1

const pad = (n: number, width = 2) => String(n).padStart(width, '0')
/** `2026-12-14`: the key a grid cell carries in `data-date`, and a stable sort key. */
export const dayKey = (d: Date): string => `${pad(d.getFullYear(), 4)}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`

/** The Thursday of the ISO week of `d`, in UTC: its year is the year the week belongs to. */
const isoThursday = (d: Date): Date => {
  const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()))
  t.setUTCDate(t.getUTCDate() + 4 - (t.getUTCDay() || 7))
  return t
}
/** ISO 8601 week number (weeks start on Monday, week 1 holds the first Thursday). */
export function isoWeek(d: Date): number {
  const t = isoThursday(d)
  const first = Date.UTC(t.getUTCFullYear(), 0, 1)
  return Math.ceil(((t.getTime() - first) / 86400000 + 1) / 7)
}

/** The first day of the week for a locale: 0 Sunday to 6 Saturday. Falls back to Monday where `Intl` does not say. */
export function weekStartOf(locale: string): number {
  try {
    const info = (new Intl.Locale(locale) as unknown as { getWeekInfo?: () => { firstDay: number }; weekInfo?: { firstDay: number } })
    const first = (info.getWeekInfo?.() ?? info.weekInfo)?.firstDay
    return first === undefined ? 1 : first % 7
  } catch {
    return 1
  }
}

/** The 42 days (six weeks) that show a month, starting on `weekStart` (0 Sunday to 6 Saturday). `month` is 1 to 12. */
export function monthGrid(year: number, month: number, weekStart = 1): Date[] {
  const first = new Date(year, month - 1, 1)
  const back = (first.getDay() - weekStart + 7) % 7
  return Array.from({ length: 42 }, (_, i) => new Date(year, month - 1, 1 - back + i))
}

/**
 * Where a key moves the focus on a grid of days, or null for any other key. Arrows move a day or a week, PageUp
 * and PageDown a month (a year with Shift), Home and End go to the start and the end of the week.
 */
export function moveDay(e: Pick<KeyboardEvent, 'key' | 'shiftKey'>, from: Date, weekStart = 1): Date | null {
  switch (e.key) {
    case 'ArrowRight': return addDays(from, 1)
    case 'ArrowLeft': return addDays(from, -1)
    case 'ArrowDown': return addDays(from, 7)
    case 'ArrowUp': return addDays(from, -7)
    case 'PageUp': return e.shiftKey ? addYears(from, -1) : addMonths(from, -1)
    case 'PageDown': return e.shiftKey ? addYears(from, 1) : addMonths(from, 1)
    case 'Home': return addDays(from, -((from.getDay() - weekStart + 7) % 7))
    case 'End': return addDays(from, 6 - ((from.getDay() - weekStart + 7) % 7))
    default: return null
  }
}

export function monthNames(locale: string, style: 'long' | 'short' = 'long'): string[] {
  const f = new Intl.DateTimeFormat(locale, { month: style })
  return Array.from({ length: 12 }, (_, i) => f.format(new Date(2026, i, 1)))
}

/** Weekday names from `weekStart`, in the locale. */
export function weekdayNames(locale: string, weekStart = 1, style: 'short' | 'narrow' | 'long' = 'short'): string[] {
  const f = new Intl.DateTimeFormat(locale, { weekday: style })
  // 2026-12-13 is a Sunday.
  return Array.from({ length: 7 }, (_, i) => f.format(new Date(2026, 11, 13 + ((weekStart + i) % 7))))
}

const TOKENS = /\[([^\]]*)\]|YYYY|YY|MMMM|MMM|MM|M|DD|D|HH|H|hh|h|mm|m|ss|s|A|a|Q|WW|W|GGGG/g

/** Format with dayjs tokens: YYYY YY MMMM MMM MM M DD D HH H hh h mm m ss s A a Q WW W, GGGG (the ISO year the week belongs to), and `[text]` kept as it is. */
export function formatDate(d: Date, format: string, locale = 'en-US'): string {
  const h12 = d.getHours() % 12 || 12
  return format.replace(TOKENS, (token, literal?: string) => {
    if (literal !== undefined) return literal
    switch (token) {
      case 'YYYY': return pad(d.getFullYear(), 4)
      case 'YY': return pad(d.getFullYear() % 100)
      case 'MMMM': return monthNames(locale)[d.getMonth()]!
      case 'MMM': return monthNames(locale, 'short')[d.getMonth()]!
      case 'MM': return pad(d.getMonth() + 1)
      case 'M': return String(d.getMonth() + 1)
      case 'DD': return pad(d.getDate())
      case 'D': return String(d.getDate())
      case 'HH': return pad(d.getHours())
      case 'H': return String(d.getHours())
      case 'hh': return pad(h12)
      case 'h': return String(h12)
      case 'mm': return pad(d.getMinutes())
      case 'm': return String(d.getMinutes())
      case 'ss': return pad(d.getSeconds())
      case 's': return String(d.getSeconds())
      case 'A': return d.getHours() < 12 ? 'AM' : 'PM'
      case 'a': return d.getHours() < 12 ? 'am' : 'pm'
      case 'Q': return String(quarterOf(d))
      case 'WW': return pad(isoWeek(d))
      case 'GGGG': return pad(isoThursday(d).getUTCFullYear(), 4)
      default: return String(isoWeek(d)) // W
    }
  })
}

const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
const PARSE: Record<string, string> = {
  YYYY: '(\\d{4})', YY: '(\\d{2})', MM: '(\\d{2})', M: '(\\d{1,2})', DD: '(\\d{2})', D: '(\\d{1,2})', HH: '(\\d{2})', H: '(\\d{1,2})',
  hh: '(\\d{2})', h: '(\\d{1,2})', mm: '(\\d{2})', m: '(\\d{1,2})', ss: '(\\d{2})', s: '(\\d{1,2})', A: '([AaPp][Mm])', a: '([AaPp][Mm])', Q: '([1-4])',
}

/** A text in one spelling, to compare month names in any case. A few locales write a no-break space. */
const fold = (text: string, locale: string) => text.normalize('NFC').replace(/[\u00a0\u202f]/g, ' ').toLocaleLowerCase(locale)

/**
 * Read a text written in `format` (the tokens of `formatDate` without the week). A month name is read as `formatDate` writes it in `locale`, in
 * upper or lower case. Returns null when the text does not fit, when more than one date fits it, or when it names a day or a time that does not
 * exist (`2026-02-31`, `10:75`). A time that the change to summer time skips becomes the one after it, as with `Date`. A format with no date part takes the day from `base`; a missing month or day is 1, a missing time part is 0.
 */
export function parseDate(text: string, format: string, base: Date = new Date(), locale = 'en-US'): Date | null {
  return readDateText(text, format, base, locale)?.date ?? null
}

/** As `parseDate`, and what `Date` made of the text without a word. `skipped`: the clocks skip that time on that day. `halves`: it says `10:00 PM` in `HH:mm A`. */
export function readDateText(text: string, format: string, base: Date, locale: string): { date: Date; skipped: boolean; halves: boolean } | null {
  const tokens = [...format.matchAll(TOKENS)]
  const named = tokens.some(([token]) => token === 'MMMM' || token === 'MMM')
  const plain = (part: string) => escapeRe(named ? fold(part, locale) : part)
  const names: Record<string, string[]> = {}
  const order: string[] = []
  // The same pattern twice: one takes as much as it can for each part, the other as little. Only when both agree is there one way to read the text.
  let [most, least] = ['', '']
  let last = 0
  for (const m of tokens) {
    const [token, literal] = m
    let long = plain(format.slice(last, m.index))
    let short = long
    last = m.index + token.length
    if (literal !== undefined) {
      long += plain(literal)
      short = long
    } else if (token === 'MMMM' || token === 'MMM') {
      names[token] = monthNames(locale, token === 'MMMM' ? 'long' : 'short').map((name) => fold(name, locale))
      const sorted = names[token].map(escapeRe).sort((a, b) => b.length - a.length)
      long += `(${sorted.join('|')})`
      short += `(${sorted.reverse().join('|')})`
      order.push(token)
    } else if (PARSE[token]) {
      long += PARSE[token]
      short += PARSE[token].replace('{1,2}', '{1,2}?')
      order.push(token)
    } else return null // a week number cannot be read back
    most += long
    least += short
  }
  const end = plain(format.slice(last))
  const given = named ? fold(text.trim(), locale) : text.trim()
  const found = new RegExp(`^${most}${end}$`).exec(given)
  if (!found || new RegExp(`^${least}${end}$`).exec(given)!.some((part, i) => part !== found[i])) return null
  const v: Record<string, number | string> = {}
  order.forEach((token, i) => (v[token] = found[i + 1]!))
  const num = (...names: string[]) => {
    for (const n of names) if (v[n] !== undefined) return Number(v[n])
    return undefined
  }
  const byName = (token: string) => {
    const at = names[token]?.indexOf(String(v[token])) ?? -1
    // Two months of one name: nobody can tell which.
    return at < 0 ? undefined : names[token]!.lastIndexOf(String(v[token])) === at ? at + 1 : NaN
  }
  const hasDate = ['YYYY', 'YY', 'MMMM', 'MMM', 'MM', 'M', 'DD', 'D', 'Q'].some((t) => t in v)
  let year = num('YYYY') ?? (v.YY !== undefined ? 2000 + Number(v.YY) : undefined)
  const months = [num('MM', 'M'), byName('MMMM'), byName('MMM')].filter((n) => n !== undefined)
  // A format with the number and the name of the month: the two have to be one month.
  if (months.some((n) => n !== months[0])) return null
  let month = months[0] ?? (v.Q !== undefined ? (Number(v.Q) - 1) * 3 + 1 : undefined)
  let day = num('DD', 'D')
  if (!hasDate) [year, month, day] = [base.getFullYear(), base.getMonth() + 1, base.getDate()]
  year ??= base.getFullYear()
  month ??= 1
  day ??= 1
  let hour = num('HH', 'H')
  const h12 = num('hh', 'h')
  const minute = num('mm', 'm') ?? 0
  const second = num('ss', 's') ?? 0
  // `Date` rolls these over into the next hour or day without a word.
  if ((hour ?? 0) > 23 || (h12 ?? 0) > 12 || minute > 59 || second > 59) return null
  if (hour === undefined && h12 !== undefined) {
    const pm = String(v.A ?? v.a ?? 'am').toLowerCase() === 'pm'
    hour = (h12 % 12) + (pm ? 12 : 0)
  }
  const out = new Date(year, month - 1, day, hour ?? 0, minute, second)
  const sameDay = out.getFullYear() === year && out.getMonth() === month - 1 && out.getDate() === day
  if (!sameDay || Number.isNaN(out.getTime())) return null
  const half = v.A ?? v.a
  return {
    date: out,
    // Without an hour in the text the day is enough: where the clocks change at midnight it starts at 01:00.
    skipped: hour !== undefined && (out.getHours() !== hour || out.getMinutes() !== minute),
    halves: half !== undefined && (String(half).toLowerCase() === 'pm') !== (hour ?? 0) >= 12,
  }
}

/** The second of the day, to put two times in order whatever their dates. */
export const secondOfDay = (date: Date): number => date.getHours() * 3600 + date.getMinutes() * 60 + date.getSeconds()

/**
 * Whether `end` of a range was typed past the other end while that one still has its old value: a new range is being typed.
 * The pair then waits in its fields for the other end. Swapping at once would put the old value where nobody typed it.
 * `order` gives what is compared: the moment for dates, `secondOfDay` for times.
 */
export function awaitsOtherEnd(pair: readonly [Date | null, Date | null], old: readonly [Date | null, Date | null], end: 0 | 1, order: (date: Date) => number = Number): boolean {
  const [from, to] = pair
  const other = end === 0 ? 1 : 0
  const was = old[other]
  return !!from && !!to && !!was && order(from) > order(to) && order(pair[other]!) === order(was)
}

/**
 * Tab inside an open picker panel: move the focus to the next stop (the previous one with `back`) and say whether there
 * was one. The stops are the enabled buttons, and one place in each grid of days and each time column. When it returns
 * false the focus is about to leave: the caller closes the panel and focuses the field, and the browser's own Tab goes on
 * from there.
 */
export function movePanelFocus(panel: HTMLElement, back = false): boolean {
  const from = document.activeElement
  if (!from || !panel.contains(from)) return false
  // Inside a grid or a column the arrow keys move, so the rest of it is not a stop.
  const group = from.closest('[role="grid"], [role="listbox"]')
  const inGroup = (el: Element) => !!group && panel.contains(group) && group.contains(el)
  const side = back ? Node.DOCUMENT_POSITION_PRECEDING : Node.DOCUMENT_POSITION_FOLLOWING
  const stops = [...panel.querySelectorAll<HTMLElement>('button:not([disabled]):not([tabindex="-1"]), [tabindex="0"]')]
    .filter((el) => !inGroup(el) && !el.closest('[hidden]') && from.compareDocumentPosition(el) & side)
  if (back) stops.reverse()
  // A button that the narrow layout hides cannot take the focus: go on to the next one.
  return stops.some((el) => {
    el.focus()
    return document.activeElement === el
  })
}

/**
 * Focus an element that may not be shown yet: a panel is invisible until the floating helper has placed it, and an
 * invisible element cannot take the focus. Tries again on the next frames, up to `tries`.
 */
export function focusSoon(find: () => HTMLElement | null | undefined, tries = 20): void {
  const el = find()
  el?.focus()
  if (el && document.activeElement !== el && tries > 0) requestAnimationFrame(() => focusSoon(find, tries - 1))
}
