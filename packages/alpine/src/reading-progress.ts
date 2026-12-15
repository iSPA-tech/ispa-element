import { observeScroll } from '@ispa-tech/element-core'

export type ReadingProgressOptions = {
  /** CSS selector of the article to measure; empty (or no match) measures the whole page. */
  target?: string
}

/**
 * `x-data="ispaReadingProgress({ target })"` on the root of a `<x-ispa::reading-progress>`. Keeps `scale` (0..1, the
 * share of the page or article read) for the bar's `scaleX`.
 */
export function ispaReadingProgress(options: ReadingProgressOptions = {}) {
  let stop: (() => void) | null = null
  return {
    scale: 0,
    init(this: { scale: number }) {
      const self = this
      const el = options.target ? document.querySelector(options.target) : null
      stop = observeScroll((state) => {
        self.scale = Math.round(state.progress * 10000) / 10000
      }, el)
    },
    destroy() {
      stop?.()
    },
  }
}
