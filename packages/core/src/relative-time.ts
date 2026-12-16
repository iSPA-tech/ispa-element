/**
 * How long ago `from` was, in words for `locale` ("2 minutes ago", "now"), counted in whole minutes, hours and days.
 * `from` is an ISO 8601 string, epoch ms or a Date. Anything that is not a time gives an empty string.
 */
export function relativeTime(from: string | number | Date, now: number, locale?: string): string {
  const at = from instanceof Date ? from.getTime() : typeof from === 'number' ? from : typeof from === 'string' && from.trim() !== '' ? Date.parse(from) : Number.NaN
  if (!Number.isFinite(at) || !Number.isFinite(now)) return ''
  const minutes = Math.floor((now - at) / 60_000)
  const format = new Intl.RelativeTimeFormat(locale || undefined, { numeric: 'auto' })
  if (minutes < 1) return format.format(0, 'second')
  if (minutes < 60) return format.format(-minutes, 'minute')
  if (minutes < 1_440) return format.format(-Math.floor(minutes / 60), 'hour')
  return format.format(-Math.floor(minutes / 1_440), 'day')
}
