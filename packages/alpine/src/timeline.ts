import { watchExpressiveMotion, watchTimeline } from '@ispa-tech/element-core'

/**
 * `x-data="ispaTimeline"` on the `<ol>` of a `<x-ispa::timeline progress>`. Under `data-motion="expressive"` on an
 * ancestor, and when the OS does not ask for reduced motion, the scroll position lights each item once its dot has
 * passed the middle of the viewport (`data-state`) and fills its line (`--fill`). Otherwise the markup stays as the
 * server wrote it: every item lit and every line full. Both settings are followed while the page is open.
 */
export function ispaTimeline() {
  let stop: (() => void) | null = null
  let stopMotion: (() => void) | null = null
  return {
    init(this: { $el: HTMLElement }) {
      const root = this.$el
      stopMotion = watchExpressiveMotion(() => root, (on) => {
        stop?.()
        stop = on ? watchTimeline(root) : null
      })
    },
    destroy() {
      stopMotion?.()
      stop?.()
      stopMotion = stop = null
    },
  }
}
