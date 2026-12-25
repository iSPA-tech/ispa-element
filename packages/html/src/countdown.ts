import { bemClasses, countdownRecipe, countdownTarget, countdownWords, startCountdown, type CountdownUnit } from '@ispa-tech/element-core'
import { draw, escapeText, fill, IspaElement, textOf } from './base.ts'

const WORD: Record<CountdownUnit, string> = { days: 'Days', hours: 'Hours', minutes: 'Minutes', seconds: 'Seconds' }

/**
 * `<ispa-countdown class="ispa-countdown" to="2027-01-01T00:00:00+07:00" label="Sale ends">`: the time left, in boxes. What the page wrote
 * in the tag, such as the date itself, shows while there is no script. Attributes: `units="days hours"` (all four when left out),
 * `look="flip"`, `show-date="false"`, `locale` (else the `lang` of the page). It sends `ispa:finish` when the time runs out.
 */
export class IspaCountdown extends IspaElement {
  static observedAttributes = ['to', 'units', 'look', 'label', 'locale', 'show-date']

  protected start(): () => void {
    const text = (key: string, fallback: string) => textOf(this, `ispa.countdown.${key}`, fallback)
    const flip = this.getAttribute('look') === 'flip'
    const { parts } = bemClasses(countdownRecipe, { look: flip ? 'flip' : 'default' })
    const locale = this.getAttribute('locale') ?? this.closest<HTMLElement>('[lang]')?.lang ?? 'en-US'
    const to = this.getAttribute('to') ?? ''
    const target = countdownTarget(/^\d+$/.test(to) ? Number(to) : to)
    const listed = this.getAttribute('units')?.split(/[\s,]+/)
    const units = (Object.keys(WORD) as CountdownUnit[]).filter((unit) => listed?.includes(unit) ?? true)

    const frame = draw(
      `<div class="${parts.frame}"><div class="${parts.boxes}" aria-hidden="true">${units
        .map((unit) => `<div class="${parts.unit}"><span class="${parts.value}"></span><span class="${parts['unit-label']}">${escapeText(text(unit, WORD[unit]))}</span></div>`)
        .join('')}</div></div>`,
    )
    const boxes = frame.firstElementChild as HTMLElement
    const values = units.map((_, i) => boxes.children[i]!.firstElementChild!)
    const ended = draw(`<p class="${parts.ended}">${escapeText(text('ended', 'Ended'))}</p>`)
    const words = draw(`<span class="${parts.summary}"></span>`)
    const at = new Date(target)
    const dated = this.getAttribute('show-date') !== 'false' && !Number.isNaN(at.getTime())
    const date = dated
      ? draw(`<p class="${parts.date}"><time datetime="${at.toISOString()}">${escapeText(new Intl.DateTimeFormat(locale, { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit', timeZoneName: 'short' }).format(at))}</time></p>`)
      : null

    const own = ['role', 'aria-label'].filter((name) => !this.hasAttribute(name))
    if (own.includes('role')) this.setAttribute('role', 'timer')
    if (own.includes('aria-label')) this.setAttribute('aria-label', this.getAttribute('label') ?? text('label', 'Countdown'))
    const back = fill(this, frame, words, ...(date ? [date] : []))

    // A piece whose number changed is a new element, so its movement plays again.
    const put = (box: Element, digits: string[]) =>
      digits.forEach((digit, i) => {
        const old = box.children[i]
        if (old?.textContent !== digit) (old ?? box.appendChild(draw('<span></span>'))).replaceWith(draw(`<span class="${flip ? parts.digit : parts.number}">${digit}</span>`))
      })
    const coarse = units.some((unit) => unit !== 'seconds')
    let running = false
    let spoken = ''
    let spokenAt = 0
    const stop = startCountdown(
      target,
      ({ parts: left, done }) => {
        units.forEach((unit, i) => {
          const shown = String(left[unit] ?? 0).padStart(2, '0')
          put(values[i]!, flip ? [...shown] : [shown])
        })
        boxes.dataset.ended = String(done)
        if (done) {
          frame.append(ended)
          words.remove()
          // A date in the past is not one that ran out.
          if (running) this.dispatchEvent(new CustomEvent('ispa:finish', { bubbles: true }))
        } else {
          // What is spoken changes at most once a minute.
          const now = countdownWords(left, locale)
          if (!spoken || (coarse ? now !== spoken : Date.now() - spokenAt >= 60_000)) {
            spoken = now
            spokenAt = Date.now()
            words.textContent = text('left', '{time} left').replace('{time}', now)
          }
        }
        running = !done
      },
      units,
    )
    return () => {
      stop()
      back()
      for (const name of own) this.removeAttribute(name)
    }
  }
}
