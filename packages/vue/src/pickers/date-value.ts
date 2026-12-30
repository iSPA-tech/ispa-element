import { formatDate, parseDate, timeDay } from '@ispa-tech/element-core'

/** What the pickers need from a dayjs (or moment) value. Duck-typed: this package never imports dayjs at load time. */
type DayjsLike = {
  toDate(): Date
  clone(): DayjsLike
  isValid(): boolean
  date(n: number): DayjsLike
  year(n: number): DayjsLike
  month(n: number): DayjsLike
  hour(n: number): DayjsLike
  minute(n: number): DayjsLike
  second(n: number): DayjsLike
  millisecond(n: number): DayjsLike
}

let make: ((date: Date) => unknown) | null = null
let loading: Promise<void> | null = null

/**
 * Load dayjs (an optional peer) the first time a picker may have to make a dayjs value. Without dayjs installed
 * the pickers still work on strings and `Date` values.
 */
export function loadDayjs(): Promise<void> {
  loading ??= import('dayjs')
    .then((m) => {
      make = (m.default ?? m) as (date: Date) => unknown
    })
    .catch(() => undefined)
  return loading
}

export const isDayjs = (v: unknown): v is DayjsLike =>
  typeof v === 'object' && v !== null && typeof (v as DayjsLike).toDate === 'function' && typeof (v as DayjsLike).clone === 'function' && typeof (v as DayjsLike).isValid === 'function'

const valid = (d: Date): Date | null => (Number.isNaN(d.getTime()) ? null : d)

/** The `Date` a bound value stands for: a dayjs, a `Date`, a number, or a string read with `valueFormat` (else `fallback`, on the day of `base`). */
export function readDate(value: unknown, valueFormat: string, fallback: string, locale?: string, base?: Date | null): Date | null {
  if (value === null || value === undefined || value === '') return null
  if (isDayjs(value)) return value.isValid() ? value.toDate() : null
  if (value instanceof Date) return valid(new Date(value))
  if (typeof value === 'number') return valid(new Date(value))
  if (typeof value === 'string') return parseDate(value, valueFormat || fallback, base ?? undefined, locale) ?? (valueFormat ? null : valid(new Date(value)))
  return null
}

/**
 * The value to emit for `date`, in the type of the `current` value: a dayjs stays a dayjs (cloned, so its plugins and
 * locale stay), a string is written with `valueFormat` (else `fallback`), a `Date` stays a `Date`. With no current
 * value, `valueFormat` gives a string and otherwise a dayjs when dayjs is loaded.
 */
export function writeDate(date: Date | null, current: unknown, valueFormat: string, fallback: string, locale: string): unknown {
  if (date === null) return null
  if (isDayjs(current)) {
    // `date(1)` first: setting the month of a 31st would roll into the next month.
    return current.clone().date(1).year(date.getFullYear()).month(date.getMonth()).date(date.getDate()).hour(date.getHours()).minute(date.getMinutes()).second(date.getSeconds()).millisecond(0)
  }
  if (typeof current === 'string' || (current === null || current === undefined || current === '') && valueFormat) return formatDate(date, valueFormat || fallback, locale)
  if (typeof current === 'number') return date.getTime()
  if (current instanceof Date) return new Date(date)
  return make ? make(date) : new Date(date)
}

/** The day of a time that a string holds or will hold. Null for a value with a day of its own: a `Date`, a dayjs, or the one of today that is made without a value. */
export const dayOfText = (current: unknown, valueFormat: string, fallback: string): Date | null =>
  (typeof current === 'string' && current) || ((current === null || current === undefined || current === '') && valueFormat) ? timeDay(valueFormat || fallback) : null

/** A `Date` handed to a page's callback (`disabledDate`): a dayjs when dayjs is loaded, else the `Date`. */
export const forCallback = (date: Date): unknown => (make ? make(date) : date)

/** The time moved back to the steps of the columns, so "Now" gives a value the panel also offers. */
export function toStep(date: Date, step: { hourStep?: number; minuteStep?: number; secondStep?: number }, twelve = false): Date {
  const down = (n: number, by = 1) => n - (n % Math.max(1, by))
  // The 12-hour column counts 1 to 12, so its steps start at 1.
  const h = date.getHours()
  const half = h % 12 || 12
  const hours = twelve ? ((down(half - 1, step.hourStep) + 1) % 12) + (h >= 12 ? 12 : 0) : down(h, step.hourStep)
  return new Date(date.getFullYear(), date.getMonth(), date.getDate(), hours, down(date.getMinutes(), step.minuteStep), down(date.getSeconds(), step.secondStep))
}
