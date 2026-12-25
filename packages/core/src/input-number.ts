/** Number field arithmetic without any DOM: reading typed text, rounding, and one step up or down. */

export interface NumberLimits {
  min: number
  max: number
  /** Number of decimals kept; null keeps what there is. */
  precision: number | null
}

export type NumberParser = ((text: string) => number | string) | null | undefined

const decimals = (n: number | string) => {
  const text = String(n)
  if (/e-/i.test(text)) return Number(text.split(/e-/i)[1]) + (text.split(/e-/i)[0]!.split('.')[1]?.length ?? 0)
  return text.split('.')[1]?.length ?? 0
}

export function toNumberValue(value: number | string | null | undefined): number | null {
  if (value === null || value === undefined || value === '') return null
  const n = typeof value === 'number' ? value : Number(value)
  return Number.isFinite(n) ? n : null
}

/** Move the decimal point through the text of the number, which may already have an exponent (1e-7). */
const shift = (n: number, by: number) => {
  const [digits, exponent = '0'] = String(n).split('e')
  return Number(`${digits}e${Number(exponent) + by}`)
}
/** Round to `places`, without the binary noise of 0.1 + 0.2. */
const round = (n: number, places: number) => shift(Math.round(shift(n, places)), -places)

export const fixNumber = (n: number, precision: number | null) => (precision === null ? n : round(n, precision))

/** The text of a number: fixed decimals with `precision`, otherwise the shortest form. Always a dot. */
export const plainNumber = (n: number, precision: number | null) => (precision === null ? String(n) : n.toFixed(precision))

/** The number in a text, through `parser` when there is one. A lone minus sign or a trailing dot is not a number yet. */
export function parseNumberText(text: string, parser?: NumberParser): number | null {
  const cleaned = (parser ? String(parser(text)) : text).trim()
  if (cleaned === '' || cleaned === '-' || cleaned === '.' || cleaned === '-.') return null
  const n = Number(cleaned)
  return Number.isFinite(n) ? n : null
}

/**
 * The value while the person types: null for an emptied field, undefined when the text is not to be reported yet. Out of range
 * while typing ("1" on the way to "15" with min 10) is settled on leaving, not on each key.
 */
export function typedNumber(text: string, { min, max, precision }: NumberLimits, parser?: NumberParser): number | null | undefined {
  if (text.trim() === '') return null
  const n = parseNumberText(text, parser)
  return n === null || n < min || n > max ? undefined : fixNumber(n, precision)
}

/** The value when the field is left: clamped and rounded. An unreadable text goes back to `current`. */
export function settledNumber(text: string, current: number | null, { min, max, precision }: NumberLimits, parser?: NumberParser): number | null {
  if (text.trim() === '') return null
  const typed = parseNumberText(text, parser)
  return typed === null ? current : fixNumber(Math.min(max, Math.max(min, typed)), precision)
}

/** One step up or down, `factor` steps at once. From empty the first step lands on the minimum when there is one, else one step from zero. */
export function stepNumber(current: number | null, direction: 1 | -1, step: number | string, factor: number, { min, max, precision }: NumberLimits): { value: number; offset: number } {
  const size = Number(step) || 1
  const offset = size * factor
  const places = precision ?? Math.max(decimals(size), current === null ? 0 : decimals(current))
  const from = current ?? (Number.isFinite(min) ? min - direction * offset : 0)
  const next = Math.min(max, Math.max(min, round(from + direction * offset, places)))
  return { value: fixNumber(next, precision), offset }
}
