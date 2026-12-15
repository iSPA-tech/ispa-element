import { observeScroll, scrollToTop } from '@ispa-tech/element-core'

export type BackToTopOptions = {
  /** Pixels the visitor scrolls before the button appears. Default 400. */
  threshold?: number
}

/**
 * `x-data="ispaBackToTop({ threshold })"` on the `<button>` of a `<x-ispa::back-to-top>`. The server writes the button
 * hidden; this script keeps `shown` (past the threshold) and `dashoffset` (0..100, for the progress ring) from the
 * scroll position. `go()` scrolls to the top and moves focus into the page.
 */
export function ispaBackToTop(options: BackToTopOptions = {}) {
  let stop: (() => void) | null = null
  return {
    shown: false,
    dashoffset: 100,
    init(this: { shown: boolean; dashoffset: number }) {
      const self = this
      stop = observeScroll((state) => {
        self.shown = state.y > (options.threshold ?? 400)
        self.dashoffset = Math.round((1 - state.progress) * 1000) / 10
      })
    },
    go() {
      scrollToTop()
    },
    destroy() {
      stop?.()
    },
  }
}
