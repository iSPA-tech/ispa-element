import { bemClasses, onRestored, ratioOf, sliderRecipe } from '@ispa-tech/element-core'
import { draw, IspaElement } from './base.ts'

/**
 * `<ispa-slider>` around an `<input type="range">`: draws the rail, the handle and the value bubble under it. The native range keeps the
 * pointer, the keys and the value. After the page sets the value by a script, call `refresh()`.
 */
export class IspaSlider extends IspaElement {
  protected start(): (() => void) | undefined {
    const input = this.querySelector<HTMLInputElement>('input[type="range"]')
    if (!input) return
    const { root, parts } = bemClasses(sliderRecipe)
    const names = root.split(' ')
    this.classList.add(...names)
    input.classList.add(parts.input!)
    const drawn = [
      draw(`<span class="${parts.rail}" aria-hidden="true"></span>`),
      draw(`<span class="${parts.track}" aria-hidden="true"></span>`),
      draw(`<span class="${parts.handle}" aria-hidden="true"><span class="${parts.tooltip}"></span></span>`),
    ]
    this.prepend(...drawn)
    const show = () => {
      this.style.setProperty('--slider-pos', `${ratioOf(input.valueAsNumber, Number(input.min || 0), Number(input.max || 100)) * 100}%`)
      drawn[2]!.firstElementChild!.textContent = input.value
    }
    show()
    const stopRestored = onRestored(this, show)
    const events = new AbortController()
    const { signal } = events
    input.addEventListener('input', show, { signal })
    input.addEventListener('pointerdown', () => !input.disabled && this.setAttribute('data-dragging', ''), { signal })
    // The release may happen anywhere on the page.
    for (const type of ['pointerup', 'pointercancel']) addEventListener(type, () => this.removeAttribute('data-dragging'), { signal })
    // The form puts its fields back after the event.
    document.addEventListener('reset', (event) => event.target === input.form && setTimeout(show), { signal })
    return () => {
      events.abort()
      stopRestored()
      for (const el of drawn) el.remove()
      input.classList.remove(parts.input!)
      this.classList.remove(...names)
      this.style.removeProperty('--slider-pos')
    }
  }
}
