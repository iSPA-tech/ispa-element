import { bemClasses, countRecipe, createCounter, odometerDigits, watchExpressiveMotion } from '@ispa-tech/element-core'
import { draw, escapeText, fill, IspaElement } from './base.ts'

/**
 * `<ispa-count class="ispa-count" value="1280">1,280</ispa-count>`: a number that counts to its new value when the page changes `value`.
 * The text in the tag is what shows without the script; a tag without `value` shows it always.
 * Attributes: `mode="odometer"` (each digit slides), `duration` (a duration token: `fast`, `base`, `slow` …), `locale` (else the `lang` of the
 * page) and `format`, the options of `Intl.NumberFormat` as JSON: `{"style": "currency", "currency": "VND"}`.
 */
export class IspaCount extends IspaElement {
  static observedAttributes = ['value', 'mode', 'duration', 'locale', 'format']

  #change: (() => void) | null = null

  override attributeChangedCallback(name: string, from: string | null, to: string | null): void {
    if (name === 'value' && this.#change) this.#change()
    else super.attributeChangedCallback(name, from, to)
  }

  protected start(): () => void {
    const number = () => {
      const value = this.getAttribute('value')
      return value === null || value.trim() === '' || !Number.isFinite(Number(value)) ? null : Number(value)
    }
    const locale = this.getAttribute('locale') ?? this.closest<HTMLElement>('[lang]')?.lang ?? 'en-US'
    const format = new Intl.NumberFormat(locale, JSON.parse(this.getAttribute('format') ?? '{}'))
    const duration = this.getAttribute('duration') ?? 'base'
    const odometer = this.getAttribute('mode') === 'odometer'
    const empty = number() === null ? (this.textContent ?? '').trim() : '—'
    const value = draw('<span></span>')
    const back = fill(this, value)
    // The part that is seen is hidden from a screen reader whenever it is not the final number as plain text.
    const final = draw(`<span class="${bemClasses(countRecipe).parts.final}"></span>`)
    const show = (shown: number | null, moving: boolean) => {
      const amount = number()
      const slides = odometer && amount !== null
      const { parts } = bemClasses(countRecipe, { duration, odometer: slides })
      value.className = parts.value!
      final.textContent = amount === null ? empty : format.format(amount)
      if (slides) roll(final.textContent, parts)
      else value.textContent = shown === null ? empty : format.format(shown)
      if (slides || moving) {
        value.setAttribute('aria-hidden', 'true')
        this.append(final)
      } else {
        value.removeAttribute('aria-hidden')
        final.remove()
      }
    }
    /** The columns are counted from the right, so the units stay the units when the number grows. */
    const roll = (text: string, parts: Record<string, string>) => {
      const old = [...value.children].reverse()
      const columns = odometerDigits(text).reverse().map(({ char, digit }, i) => {
        const strip = old[i]?.querySelector<HTMLElement>(`.${countRecipe.block}__strip`)
        if (digit !== null && strip) {
          strip.style.setProperty('--d', String(digit))
          return old[i]!
        }
        if (digit === null) return draw(`<span class="${parts.still}">${escapeText(char)}</span>`)
        return draw(`<span class="${parts.column}"><span class="${parts.strip}" style="--d: ${digit}">${Array.from({ length: 10 }, (_, n) => `<span class="${parts.cell}">${n}</span>`).join('')}</span></span>`)
      })
      columns.reverse().forEach((column, i) => value.children[i] !== column && value.insertBefore(column, value.children[i] ?? null))
      while (value.children.length > columns.length) value.lastElementChild!.remove()
    }
    const counter = createCounter({
      value: number, element: () => this, duration: () => duration, enabled: () => !odometer,
      maxDecimals: () => format.resolvedOptions().maximumFractionDigits ?? 0, onChange: show,
    })
    let previous = number()
    this.#change = () => {
      const next = number()
      if (odometer) show(next, false)
      else counter.change(next, previous)
      previous = next
    }
    show(previous, false)
    const unwatch = watchExpressiveMotion(() => this, (on) => on && !odometer && counter.intro())
    return () => {
      unwatch()
      counter.stop()
      this.#change = null
      back()
    }
  }
}
