import { watchTimeline } from '@ispa-tech/element-core'

/**
 * `x-data="ispaTimeline"` on the `<ol>` of a `<x-ispa::timeline progress>`. Under `data-motion="expressive"` on an
 * ancestor, and when the OS does not ask for reduced motion, the scroll position lights each item once its dot has
 * passed the middle of the viewport (`data-state`) and fills its line (`--fill`). Otherwise the markup stays as the
 * server wrote it: every item lit and every line full.
 */
export function ispaTimeline() {
  let stop: (() => void) | null = null
  return {
    init(this: { $el: HTMLElement }) {
      const reduce = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches
      if (reduce || this.$el.closest('[data-motion="expressive"]') == null) return
      stop = watchTimeline(this.$el)
    },
    destroy() {
      stop?.()
      stop = null
    },
  }
}
