import { createRotator, dismissBanner, isDismissed, prefersReducedMotion, type Rotator } from '@ispa-tech/element-core'

export type BannerOptions = {
  /** False: it stays closed. Default true. */
  open?: boolean
  /** Remember a dismissal under this key; empty stores nothing. */
  key?: string
  /** Days to stay away after a dismissal; 0 means a year. */
  days?: number
  /** `announcement`, `consent` or `popup`: Escape closes all but `consent`. */
  variant?: string
  /** The plain-text messages, when the banner rotates them. Two or more start the rotation. */
  messages?: string[]
  /** Milliseconds each message stays; at least 1000. Default 5000. */
  interval?: number
}

/**
 * `x-data="ispaBanner({ key, days, variant })"` on the root of a `<x-ispa::banner>`. The server writes the root
 * `hidden`; this script shows it after reading the browser's storage, so a cached page stays cacheable. `close()`
 * hides it, stores the dismissal and raises `ispa-dismiss`; the site's own buttons in the `actions` slot call it.
 * Escape pressed inside it closes an announcement or a popup but not a consent notice.
 *
 * With `messages` (two or more) the markup holds each message with `data-current` and a `[data-part="rotate"]` row
 * of buttons; `index` is the current message and `canPlay` whether the pause button shows (never under reduced
 * motion, where nothing rotates). It rotates every `interval` ms through core `createRotator`, waiting while the
 * pointer is over the banner, while the focus is inside it, while the page is hidden and after `toggle()` paused it.
 * `next()` and `previous()` move by hand and put the new message in `live`, the polite live text.
 */
export function ispaBanner(options: BannerOptions = {}) {
  let root: HTMLElement | null = null
  let onKey: ((event: KeyboardEvent) => void) | null = null
  const messages = options.messages ?? []
  const total = messages.length
  let rotator: Rotator | null = null
  let hovering = false
  let focused = false
  let stopListening: (() => void) | null = null
  const halt = () => {
    rotator?.stop()
    rotator = null
  }
  type Self = { open: boolean; index: number; canPlay: boolean; manual: boolean; live: string; close: () => void; begin: () => void }
  return {
    open: false,
    index: 0,
    canPlay: false,
    manual: false,
    live: '',
    rotates: total > 1,
    init(this: { $el: HTMLElement } & Self) {
      const self = this
      root = this.$el
      this.open = options.open !== false && !(options.key && isDismissed(options.key))
      root.hidden = !this.open
      if (total > 1) {
        this.canPlay = !prefersReducedMotion()
        const el = root
        const enter = () => {
          hovering = true
          halt()
        }
        const leave = () => {
          hovering = false
          self.begin()
        }
        const focusIn = () => {
          focused = true
          halt()
        }
        const focusOut = (event: FocusEvent) => {
          if (el.contains(event.relatedTarget as Node | null)) return
          focused = false
          self.begin()
        }
        el.addEventListener('mouseenter', enter)
        el.addEventListener('mouseleave', leave)
        el.addEventListener('focusin', focusIn)
        el.addEventListener('focusout', focusOut)
        stopListening = () => {
          el.removeEventListener('mouseenter', enter)
          el.removeEventListener('mouseleave', leave)
          el.removeEventListener('focusin', focusIn)
          el.removeEventListener('focusout', focusOut)
        }
        this.begin()
      }
      onKey = (event) => {
        // Only inside the banner: Escape elsewhere is for a dialog, a list or the page, and must not store a dismissal.
        if (event.key !== 'Escape' || event.defaultPrevented || options.variant === 'consent' || !self.open) return
        event.preventDefault()
        self.close()
      }
      root.addEventListener('keydown', onKey)
    },
    begin(this: Self) {
      halt()
      if (total < 2 || !this.canPlay || this.manual || hovering || focused || !this.open) return
      // The rotator steps from its first entry, so the current message goes first.
      const order = Array.from({ length: total }, (_, step) => (this.index + step) % total)
      const self = this
      rotator = createRotator(order.map(String), { interval: Math.max(1000, options.interval ?? 5000), onChange: (step) => (self.index = order[step]!) })
      rotator.start()
    },
    go(this: Self, step: number) {
      this.index = (this.index + step + total) % total
      // A change the person asked for is announced politely; a rotation by itself is not.
      this.live = messages[this.index] ?? ''
      this.begin()
    },
    next(this: Self & { go: (step: number) => void }) {
      this.go(1)
    },
    previous(this: Self & { go: (step: number) => void }) {
      this.go(-1)
    },
    toggle(this: Self) {
      this.manual = !this.manual
      this.begin()
    },
    close(this: { open: boolean }) {
      if (!this.open) return
      halt()
      this.open = false
      if (root) root.hidden = true
      if (options.key) dismissBanner(options.key, options.days ?? 0)
      root?.dispatchEvent(new CustomEvent('ispa-dismiss', { bubbles: true }))
    },
    destroy() {
      halt()
      stopListening?.()
      stopListening = null
      if (onKey) root?.removeEventListener('keydown', onKey)
      onKey = null
    },
  }
}
