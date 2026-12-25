import { weekStartOf } from '@ispa-tech/element-core/calendar'
import { formatStat, type StatFormat } from '@ispa-tech/element-core/stat'

// The engine of React Native has no `Intl.Locale.prototype.getWeekInfo`. These are the regions of the Unicode CLDR where the week does not start on Monday.
const SUNDAY = 'AG AS BD BR BS BT BW BZ CA CO DM DO ET GT GU HK HN ID IL IN JM JP KE KH KR LA MH MM MO MT MX MZ NI NP PA PE PH PK PR PT PY SA SG SV TH TT TW UM US VE VI WS YE ZA ZW'
const SATURDAY = 'AF BH DJ DZ EG IQ IR JO KW LY OM QA SD SY'
const LIKELY: Record<string, string> = {
  af: 'ZA', am: 'ET', ar: 'EG', bn: 'BD', en: 'US', fa: 'IR', fil: 'PH', gu: 'IN', he: 'IL', hi: 'IN', id: 'ID', ja: 'JP', km: 'KH', kn: 'IN', ko: 'KR', lo: 'LA',
  ml: 'IN', mr: 'IN', my: 'MM', ne: 'NP', pa: 'IN', pt: 'BR', ta: 'IN', te: 'IN', th: 'TH', ur: 'PK', zu: 'ZA',
}

/** The first day of the week for a locale, 0 Sunday to 6 Saturday. */
export function weekStart(locale: string): number {
  if ('getWeekInfo' in (Intl.Locale?.prototype ?? {})) return weekStartOf(locale)
  const [language = '', ...rest] = locale.split(/[-_]/)
  const region = rest.find((part) => /^[A-Z]{2}$/i.test(part))?.toUpperCase() ?? LIKELY[language.toLowerCase()]
  if (!region) return 1
  return SUNDAY.split(' ').includes(region) ? 0 : SATURDAY.split(' ').includes(region) ? 6 : 1
}

const Segmenter = (Intl as unknown as { Segmenter?: new () => { segment(text: string): Iterable<unknown> } }).Segmenter
/** The number of characters as a person counts them. */
export const countText = (text: string): number => Array.from(Segmenter ? new Segmenter().segment(text) : text.normalize('NFC')).length

// Million, billion and trillion as the Unicode CLDR shortens them, for an engine that leaves `notation: 'compact'` out, as Hermes does on iOS.
const SHORT: Record<string, [string, string, string]> = { en: ['M', 'B', 'T'], vi: ['\u00a0Tr', '\u00a0T', '\u00a0NT'] }

/** `formatStat` of the core. Without the help of the engine a number from one million up is short in English and Vietnamese and whole elsewhere. */
export function formatFigure(n: number, options: StatFormat, compact: boolean): string {
  const size = Math.abs(n) >= 1e12 ? 2 : Math.abs(n) >= 1e9 ? 1 : 0
  if (!compact || Math.abs(n) < 1e6 || options.format === 'percent') return formatStat(n, options, false)
  const isShort = new Intl.NumberFormat('en', { notation: 'compact' }).format(1e6) === '1M'
  if (isShort) return formatStat(n, options, true)
  const unit = SHORT[options.locale.split(/[-_]/)[0]!]?.[size]
  if (!unit) return formatStat(n, options, false)
  const figure = Math.round(n / 1e6 / 1000 ** size * 10) / 10
  const text = new Intl.NumberFormat(options.locale, {
    minimumFractionDigits: 0,
    maximumFractionDigits: 1,
    ...(options.format === 'currency' && { style: 'currency' as const, currency: options.currency }),
  }).format(figure)
  // The unit follows the last digit: "$1.3M", "1,3 Tr ₫".
  return text.replace(/(\d)(\D*)$/, `$1${unit}$2`)
}
