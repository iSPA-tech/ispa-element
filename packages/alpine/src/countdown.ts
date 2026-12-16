import { countdownWords, startCountdown, type CountdownResult, type CountdownUnit } from '@ispa-tech/element-core'

export type CountdownOptions = {
  /** The target as epoch ms. */
  to: number
  /** The boxes shown. Default all four. */
  units?: CountdownUnit[]
  /** BCP 47 locale for the date and the spoken words; empty takes the page language. */
  locale?: string
}

const pad = (n: number) => String(n).padStart(2, '0')

/**
 * `x-data="ispaCountdown({ to, units, locale })"` on the root of a `<x-ispa::countdown>`, with the string
 * `{time} left` as JSON in `data-labels`. `parts` is null until the first tick, so the server's `--` stays until the
 * numbers are known; `shown(unit)` gives the two-digit text; `ended` turns true once the time is up; `spoken` is the
 * text for screen readers, changed at most once a minute. The date line is rewritten with `Intl.DateTimeFormat` in
 * the visitor's time zone. The root raises `ispa-countdown-finish` once, when the time runs out while the page is open.
 */
export function ispaCountdown(options: CountdownOptions) {
  let stop: (() => void) | null = null
  let root: HTMLElement | null = null
  let spokenWords = ''
  let spokenAt = 0
  return {
    parts: null as CountdownResult['parts'] | null,
    ended: false,
    spoken: '',
    init(this: { $el: HTMLElement; parts: CountdownResult['parts'] | null; ended: boolean; spoken: string }) {
      const self = this
      root = this.$el
      let left = '{time} left'
      try {
        left = (JSON.parse(root.dataset.labels ?? '{}') as { left?: string }).left ?? left
      } catch {
        // Keep the English default.
      }
      const locale = options.locale || root.ownerDocument.documentElement.lang || undefined
      const time = root.querySelector('time')
      if (time && Number.isFinite(options.to)) {
        try {
          time.textContent = new Intl.DateTimeFormat(locale, { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit', timeZoneName: 'short' }).format(options.to)
        } catch {
          // Keep the server's text.
        }
      }
      const units = options.units ?? ['days', 'hours', 'minutes', 'seconds']
      const coarse = units.some((u) => u !== 'seconds')
      stop = startCountdown(
        options.to,
        (r) => {
          const was = self.parts !== null || self.ended
          const wasDone = self.ended
          self.parts = r.parts
          self.ended = r.done
          if (r.done) {
            self.spoken = ''
            if (was && !wasDone) root?.dispatchEvent(new CustomEvent('ispa-countdown-finish', { bubbles: true }))
            return
          }
          const words = countdownWords(r.parts, locale)
          if (!self.spoken || (coarse ? words !== spokenWords : Date.now() - spokenAt >= 60_000)) {
            spokenWords = words
            spokenAt = Date.now()
            self.spoken = left.replace('{time}', words)
          }
        },
        units,
      )
    },
    shown(unit: CountdownUnit): string {
      return this.parts ? pad(this.parts[unit] ?? 0) : '--'
    },
    destroy() {
      stop?.()
    },
  }
}
