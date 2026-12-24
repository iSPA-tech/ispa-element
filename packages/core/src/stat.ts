/** The numbers of a stat tile: the change in percent and the text of the value. Framework-free. */

export type StatFormat = {
  locale: string
  /** `number`, `currency` or `percent`. */
  format: string
  fractionDigits: number
  currency: string
}

/** Text of a number; `compact` shortens a number from one million up. */
export function formatStat(n: number, { locale, format, fractionDigits, currency }: StatFormat, compact: boolean): string {
  if (format === 'percent') return new Intl.NumberFormat(locale, { maximumFractionDigits: 1 }).format(n) + '%'
  const options: Intl.NumberFormatOptions =
    compact && Math.abs(n) >= 1_000_000
      ? { notation: 'compact', maximumFractionDigits: 1 }
      : { maximumFractionDigits: format === 'number' ? fractionDigits : 0 }
  return new Intl.NumberFormat(locale, format === 'currency' ? { style: 'currency', currency, ...options } : options).format(n)
}

/** A formatted value split into the figure and its unit (currency symbol or %), which is drawn muted. */
export function splitStatUnit(text: string): { main: string; unit: string } {
  const match = text.match(/^(.*?)\s*(₫|%|VND|đ)$/u) || text.match(/^(₫|\$|€)\s*(.*)$/u)
  if (!match) return { main: text, unit: '' }
  return /^(₫|\$|€)$/u.test(match[1]!) ? { main: match[2]!, unit: match[1]! } : { main: match[1]!, unit: match[2]! }
}

/** The change in percent: `delta`, else derived from `previous` when that is above 0, else null. */
export function statDelta(value: number | null, delta: number | null, previous: number | null): number | null {
  // Rounded to the one decimal shown first, so a change that reads 0% has no sign, arrow or colour.
  const round = (n: number) => (Math.sign(n) * Math.round(Math.abs(n) * 10)) / 10
  if (typeof delta === 'number' && Number.isFinite(delta)) return round(delta)
  if (typeof previous === 'number' && Number.isFinite(previous) && previous > 0 && value !== null && Number.isFinite(value)) {
    return round(((value - previous) / previous) * 100)
  }
  return null
}

export function statDeltaText(delta: number, locale: string): string {
  const sign = delta > 0 ? '+' : delta < 0 ? '-' : ''
  return `${sign}${new Intl.NumberFormat(locale, { maximumFractionDigits: 1 }).format(Math.abs(delta))}%`
}
