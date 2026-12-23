import { watchImage } from '@ispa-tech/element-core'
import { INVISIBLE } from './classes.ts'

/**
 * `x-data="ispaImage()"` on the wrapper of an `i-image` / `<x-ispa::image>`. Sets `data-state` on the wrapper
 * (`loading`, `loaded`, `error`) from the picture's own events, also when the picture finished before Alpine
 * started. On error the `[data-part="fallback"]` block is shown and the picture hidden. The picture is never
 * hidden before that, so it is visible without JavaScript.
 */
export function ispaImage() {
  let stop: (() => void) | null = null
  return {
    init(this: { $el: HTMLElement }) {
      const root = this.$el
      const img = root.querySelector('img')
      if (!img) return
      stop = watchImage(img, (state) => {
        root.dataset.state = state
        const fallback = root.querySelector<HTMLElement>('[data-part="fallback"]')
        if (fallback) fallback.hidden = state !== 'error'
        // Not `hidden`: a lazy picture without a box is never asked for again when its src changes.
        img.classList.toggle(INVISIBLE, state === 'error')
      })
    },
    destroy() {
      stop?.()
      stop = null
    },
  }
}
