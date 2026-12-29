/** The numbers of a stat tile: the change in percent and the text of the value. Framework-free. */

export type StatFormat = {
  locale: string
  /** `number`, `currency` or `percent`. */
  format: string
  fractionDigits: number
  currency: string
}

/** The one compact rule of the tile, `count` and `statistic`: a number is shortened from one million up, to one decimal. */
export function compactNumber(n: number): Intl.NumberFormatOptions {
  return Math.abs(n) >= 1_000_000 ? { notation: 'compact', minimumFractionDigits: 0, maximumFractionDigits: 1 } : {}
}

/** Text of a number; `compact` shortens a number from one million up. */
export function formatStat(n: number, { locale, format, fractionDigits, currency }: StatFormat, compact: boolean): string {
  if (format === 'percent') return new Intl.NumberFormat(locale, { maximumFractionDigits: 1 }).format(n) + '%'
  const short = compact ? compactNumber(n) : {}
  const options: Intl.NumberFormatOptions = short.notation ? short : { maximumFractionDigits: format === 'number' ? fractionDigits : 0 }
  return new Intl.NumberFormat(locale, format === 'currency' ? { style: 'currency', currency, ...options } : options).format(n)
}

/**
 * A formatted value split into the figure and its unit (currency symbol or %), which is drawn muted.
 * `before` says the locale writes the unit in front of the figure, so it is drawn there. A minus in front of the symbol (`-$5`)
 * keeps the text whole, because the unit would stand between the minus and the figure.
 */
export function splitStatUnit(text: string): { main: string; unit: string; before: boolean } {
  const after = text.match(/^(.*?)\s*(₫|\$|€|%|VND|đ)$/u)
  if (after) return { main: after[1]!, unit: after[2]!, before: false }
  const front = text.match(/^(₫|\$|€)\s*(.*)$/u)
  if (front) return { main: front[2]!, unit: front[1]!, before: true }
  return { main: text, unit: '', before: false }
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
