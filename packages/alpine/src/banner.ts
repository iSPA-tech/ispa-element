import { dismissBanner, isDismissed } from '@ispa-tech/element-core'

export type BannerOptions = {
  /** Remember a dismissal under this key; empty stores nothing. */
  key?: string
  /** Days to stay away after a dismissal; 0 means a year. */
  days?: number
  /** `announcement`, `consent` or `popup`: Escape closes all but `consent`. */
  variant?: string
}

/**
 * `x-data="ispaBanner({ key, days, variant })"` on the root of a `<x-ispa::banner>`. The server writes the root
 * `hidden`; this script shows it after reading the browser's storage, so a cached page stays cacheable. `close()`
 * hides it, stores the dismissal and raises `ispa-dismiss`; the site's own buttons in the `actions` slot call it.
 * Escape closes an announcement or a popup but not a consent notice.
 */
export function ispaBanner(options: BannerOptions = {}) {
  let root: HTMLElement | null = null
  let onKey: ((event: KeyboardEvent) => void) | null = null
  return {
    open: false,
    init(this: { $el: HTMLElement; open: boolean; close: () => void }) {
      const self = this
      root = this.$el
      this.open = !(options.key && isDismissed(options.key))
      root.hidden = !this.open
      onKey = (event) => {
        if (event.key === 'Escape' && options.variant !== 'consent' && self.open) self.close()
      }
      document.addEventListener('keydown', onKey)
    },
    close(this: { open: boolean }) {
      if (!this.open) return
      this.open = false
      if (root) root.hidden = true
      if (options.key) dismissBanner(options.key, options.days ?? 0)
      root?.dispatchEvent(new CustomEvent('ispa-dismiss', { bubbles: true }))
    },
    destroy() {
      if (onKey) document.removeEventListener('keydown', onKey)
      onKey = null
    },
  }
}
