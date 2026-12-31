import { bemClasses, measureIndicator, moveIndicator, observeIndicator, onRestored, segmentedRecipe, type IndicatorBox } from '@ispa-tech/element-core'
import { draw, IspaElement } from './base.ts'

/** `<ispa-segmented class="ispa-segmented …">` around labels with native radios: an indicator slides to the chosen one. */
export class IspaSegmented extends IspaElement {
  protected start(): (() => void) | undefined {
    const size = (['sm', 'md'] as const).find((name) => this.classList.contains(`ispa-segmented--${name}`)) ?? 'base'
    const mark = draw(`<span class="${bemClasses(segmentedRecipe, { size }).parts.indicator}" aria-hidden="true" hidden></span>`)
    let last: IndicatorBox | null = null
    const active = () => this.querySelector<HTMLInputElement>('input:checked')?.closest('label') ?? null
    const place = () => {
      const option = active()
      mark.hidden = !option
      if (!option) return void (last = null)
      const measure = measureIndicator(this, option)
      // The indicator scrolls with the options, so the row's own sideways scroll is added back.
      const next = { offset: measure.x + this.scrollLeft, size: measure.width }
      moveIndicator(mark, last, next, { offset: '--x', size: '--w', scale: '--sx' })
      last = next
    }
    this.prepend(mark)
    const stop = observeIndicator(this, active, place)
    // The first placement has no transition; later moves do.
    const frame = requestAnimationFrame(() => mark.setAttribute('data-ready', ''))
    const later = (event: Event) => event.target === this.querySelector('input')?.form && setTimeout(place)
    this.addEventListener('change', place)
    document.addEventListener('reset', later)
    const stopRestored = onRestored(this, place)
    return () => {
      cancelAnimationFrame(frame)
      stop()
      stopRestored()
      this.removeEventListener('change', place)
      document.removeEventListener('reset', later)
      mark.remove()
    }
  }
}
