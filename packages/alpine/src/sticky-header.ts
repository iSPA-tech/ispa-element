import { watchStickyHeader, type HeaderState } from '@ispa-tech/element-core'

export type StickyHeaderOptions = {
  /** Slide away while scrolling down and come back on the way up. Default true. */
  hide?: boolean
  /** Pixels from the top before hiding is allowed. Default 64. */
  offset?: number
}

/**
 * `x-data="ispaStickyHeader({ hide, offset })"` on the root of a `<x-ispa::sticky-header>`. Keeps `state` (`top`,
 * `pinned` or `hidden`) for the root's `data-state`. Focus inside the header, an open `<details>` or an expanded control
 * inside it keeps it shown.
 */
export function ispaStickyHeader(options: StickyHeaderOptions = {}) {
  let stop: (() => void) | null = null
  return {
    state: 'top' as HeaderState,
    init(this: { $el: HTMLElement; state: HeaderState }) {
      const self = this
      stop = watchStickyHeader(this.$el, { hide: options.hide ?? true, offset: options.offset ?? 64 }, (next) => (self.state = next))
    },
    destroy() {
      stop?.()
    },
  }
}
