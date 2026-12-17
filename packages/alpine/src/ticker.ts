import { prefersReducedMotion, watchDocumentHidden } from '@ispa-tech/element-core'

export type TickerOptions = {
  /** Run the loop. Default true. */
  autoplay?: boolean
}

/**
 * `x-data="ispaTicker({ autoplay })"` on the root of a `<x-ispa::ticker>`. The server writes the first copy
 * (`[data-part="copy"]`) only. Once the page runs this adds the second copy (`aria-hidden`, `inert`) after it and sets
 * `data-loop="true"` on the root, which starts the loop (never under reduced motion, with no items, or with autoplay off).
 * `toggle()` flips `paused` and writes `data-paused`; a hidden document writes `data-hidden`. Both stop the loop
 * through CSS. The strip that scrolls by hand (no loop) takes `tabindex="0"`. The button names come from `data-pause`
 * and `data-play` on the root, written by the server in the page language.
 */
export function ispaTicker(options: TickerOptions = {}) {
  // `$el` inside an event handler is the element that handled the event, so the root is kept from `init`.
  let root: HTMLElement | null = null
  let stop: (() => void) | null = null
  return {
    looping: false,
    paused: false,
    init(this: { $el: HTMLElement; looping: boolean }) {
      root = this.$el
      const copy = root.querySelector<HTMLElement>('[data-part="copy"]')
      const track = copy?.parentElement
      const reduced = prefersReducedMotion()
      this.looping = options.autoplay !== false && !reduced && !!copy && !!track && copy.childElementCount > 0
      if (this.looping && copy && track) {
        const second = copy.cloneNode(true) as HTMLElement
        second.setAttribute('aria-hidden', 'true')
        second.setAttribute('inert', '')
        second.classList.add('motion-reduce:hidden')
        track.append(second)
        root.dataset.loop = 'true'
      } else {
        // A strip that scrolls by hand needs the keyboard to reach it.
        const viewport = root.querySelector<HTMLElement>('[data-part="viewport"]')
        if (viewport) viewport.tabIndex = 0
      }
      const target = root
      stop = watchDocumentHidden((hidden) => (target.dataset.hidden = String(hidden)))
    },
    toggle(this: { paused: boolean }) {
      this.paused = !this.paused
      if (root) root.dataset.paused = String(this.paused)
    },
    destroy() {
      stop?.()
    },
  }
}
