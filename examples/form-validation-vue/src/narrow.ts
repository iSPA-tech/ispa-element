// A validator gets its value as `unknown`: the form does not know what the model holds, and the value can be `null` before
// anything is typed. Do not write `(rule, value: string) => ...` (it does not compile) or `value as string` (it hides a
// crash). Ask first; after the question TypeScript knows the type.

export const isText = (value: unknown): value is string => typeof value === 'string'

export const isNumber = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value)

/** A real day from a `Date` or from a text `YYYY-MM-DD`; `undefined` for anything else, also for 2026-02-31. */
export function toDay(value: unknown): Date | undefined {
  if (value instanceof Date) return Number.isNaN(value.getTime()) ? undefined : value
  const parts = isText(value) ? /^(\d{4})-(\d{2})-(\d{2})$/.exec(value) : null
  if (!parts) return undefined
  const [year, month, day] = [Number(parts[1]), Number(parts[2]), Number(parts[3])]
  const date = new Date(year, month - 1, day)
  return date.getMonth() === month - 1 && date.getDate() === day ? date : undefined
}
