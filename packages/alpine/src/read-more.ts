import { watchClamp } from '@ispa-tech/element-core'

export type ReadMoreOptions = {
  /** Lines shown while collapsed. Default 3. The server writes the same number in `--lines`; this only re-measures when it changes. */
  lines?: number
}

/**
 * `x-data="ispaReadMore({ lines })"` on the root of a `<x-ispa::read-more>`, with a child `[data-part="body"]` that
 * holds the text. `expanded` is the state of the button; `needed` turns true when the text is cut off (measured at
 * the start, on every resize of the box and when the web fonts have loaded) and shows the button; `measured` turns
 * true after the first reading and takes away the reserved row. `toggle()` opens and closes. The root gets
 * `data-state` (`collapsed` or `expanded`).
 */
export function ispaReadMore(_options: ReadMoreOptions = {}) {
  let watcher: { check: () => void; stop: () => void } | null = null
  return {
    expanded: false,
    needed: false,
    measured: false,
    init(this: { $el: HTMLElement; $watch: (key: string, cb: (value: boolean) => void) => void; $nextTick: (cb: () => void) => void; expanded: boolean; needed: boolean; measured: boolean }) {
      const self = this
      const body = this.$el.querySelector<HTMLElement>('[data-part="body"]')
      if (!body) return
      watcher = watchClamp(body, (now) => {
        // While open the clamp is off and nothing is cut: ignore that reading.
        if (!self.expanded) self.needed = now
      })
      self.measured = true
      // With the clamp put back, measure again: a resize while open may have made the text fit.
      this.$watch('expanded', (open) => {
        if (!open) this.$nextTick(() => watcher?.check())
      })
    },
    get showButton(): boolean {
      return this.expanded || this.needed
    },
    toggle() {
      this.expanded = !this.expanded
    },
    destroy() {
      watcher?.stop()
    },
  }
}
