import { observeHeadings, prefersReducedMotion, scrollChipIntoStrip } from '@ispa-tech/element-core'

/**
 * `x-data="ispaToc()"` on the `<nav>` of a `<x-ispa::toc>`. The links are the `a[data-part="link"]` elements, each with
 * the heading id in `data-id`. Keeps `active` (the heading being read, shown with `aria-current="location"`) and `open`
 * (the list on a narrow screen), scrolls on a click and puts the heading in the address bar. Raises `ispa-toc-change`
 * (detail `{ id }`) on the nav. With `data-layout="chips"` on the nav the active chip is also scrolled into view inside its
 * row (`[data-part="list"]`), never the page.
 */
export function ispaToc() {
  let stop: (() => void) | null = null
  // `$el` inside an event handler is the element that handled the event, so the nav is kept from `init`.
  let root: HTMLElement | null = null
  return {
    active: null as string | null,
    open: false,
    init(this: { $el: HTMLElement; active: string | null; $watch: (key: string, fn: () => void) => void; $nextTick: (fn: () => void) => void }) {
      const self = this
      root = this.$el
      const strip = root.dataset.layout === 'chips' ? root.querySelector<HTMLElement>('[data-part="list"]') : null
      if (strip) {
        this.$watch('active', () =>
          this.$nextTick(() => {
            const chip = strip.querySelector<HTMLElement>('[aria-current="location"]')
            if (chip) scrollChipIntoStrip(strip, chip, prefersReducedMotion() ? 'auto' : 'smooth')
          }),
        )
      }
      const ids = [...root.querySelectorAll<HTMLElement>('[data-part="link"]')].map((a) => a.dataset.id ?? '').filter(Boolean)
      stop = observeHeadings(ids, (id) => {
        self.active = id
        root?.dispatchEvent(new CustomEvent('ispa-toc-change', { detail: { id }, bubbles: true }))
      })
    },
    toggle(this: { open: boolean }) {
      this.open = !this.open
    },
    go(this: { active: string | null; open: boolean }, event: Event, id: string) {
      const target = document.getElementById(id)
      if (!target) return
      event.preventDefault()
      target.scrollIntoView({ behavior: prefersReducedMotion() ? 'instant' : 'smooth', block: 'start' })
      history.replaceState(null, '', `#${id}`)
      this.active = id
      this.open = false
      root?.dispatchEvent(new CustomEvent('ispa-toc-change', { detail: { id }, bubbles: true }))
    },
    destroy() {
      stop?.()
    },
  }
}
