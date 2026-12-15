import { rovingKeys } from '@ispa-tech/element-core'
import type { Magics } from './types.ts'

export type TabsOptions = {
  /** The key of the chosen tab, or null when none is chosen. */
  value?: string | null
  /** The key of each tab, in the order of the `[role="tab"]` links. Default: each tab's `data-key`. */
  keys?: string[]
}

/**
 * `x-data="ispaTabs({ value, keys })"` on the root of `<x-ispa::tabs>`: a `[role="tablist"]` of `[role="tab"]` links
 * (`aria-controls` names the panel) and the `[role="tabpanel"]` panels. Mirrors `i-tabs`: the bar is one tab stop (the
 * chosen tab, or the tab that holds the focus while the focus is in the bar), arrow keys, Home and End move the focus
 * and skip disabled tabs (`aria-disabled="true"`), Enter and Space choose the focused tab, a click chooses a tab
 * instead of following its link. Bind the value with `x-modelable="value"` on the same element; a `change` event
 * carries the new key in `detail`.
 *
 * Expressive layer: a line bar may hold a hidden `[data-part="indicator"]`. Under `data-motion="expressive"` on an
 * ancestor, and when the OS does not ask for reduced motion, the indicator is shown under the chosen tab and slides to
 * the next one (`--x` and `--sx`, as in `i-tabs`), and the bar gets `data-sliding` so the tabs drop their own
 * underline. Without the switch nothing changes.
 */
export function ispaTabs(options: TabsOptions = {}) {
  // DOM nodes live in plain variables: Alpine makes component state reactive, and a proxied node breaks native calls.
  let list: HTMLElement | null = null
  let indicator: HTMLElement | null = null
  let keys: string[] = []
  let stopListening: (() => void) | null = null
  let stopObserving: (() => void) | null = null
  let frame = 0

  const tabs = () => Array.from(list?.querySelectorAll<HTMLElement>('[role="tab"]') ?? [])
  const disabled = (index: number) => tabs()[index]?.getAttribute('aria-disabled') === 'true'

  /** Show the indicator under the chosen tab while the expressive layer is on; hide it otherwise. */
  function place(chosen: number) {
    if (!list || !indicator) return
    const reduce = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches
    const on = !reduce && list.closest('[data-motion="expressive"]') != null
    list.toggleAttribute('data-sliding', on)
    const tab = on ? tabs()[chosen] : undefined
    indicator.hidden = !tab
    if (!tab) return
    // The bar is `relative`, so a tab's offset is measured from the bar, as in i-tabs.
    indicator.style.setProperty('--x', `${tab.offsetLeft}px`)
    indicator.style.setProperty('--sx', String(tab.offsetWidth))
  }

  return {
    value: options.value ?? null,

    init(this: Magics & { value: string | null; sync(): void; select(index: number, focus?: boolean): void }) {
      // The own bar comes first in the root; a tabs element inside a panel has its own `x-data` and its own bar.
      list = this.$el.querySelector<HTMLElement>('[role="tablist"]')
      if (!list) return
      keys = options.keys ?? tabs().map((tab) => tab.dataset.key ?? '')
      indicator = list.querySelector<HTMLElement>('[data-part="indicator"]')
      const bar = list

      const indexOf = (event: Event) => tabs().findIndex((tab) => tab.contains(event.target as Node))
      const onClick = (event: Event) => {
        const index = indexOf(event)
        if (index < 0) return
        // The tab is a link for the no-JS page; here the click chooses it.
        event.preventDefault()
        this.select(index)
      }
      const onKeydown = (event: KeyboardEvent) => {
        const index = indexOf(event)
        const count = keys.length
        if (index < 0) return
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault()
          this.select(index)
          return
        }
        let next = rovingKeys(event, index, count)
        if (next === null) return
        event.preventDefault()
        // Disabled tabs are skipped in the direction of travel; Home looks forward and End looks back.
        const step = ['ArrowRight', 'ArrowDown', 'Home'].includes(event.key) ? 1 : -1
        for (let tries = 0; tries < count && disabled(next); tries++) next = (next + step + count) % count
        const target = tabs()[next]
        if (!target || disabled(next)) return
        // The tab that holds the focus is the tab stop while the focus is in the bar.
        tabs().forEach((tab) => tab.setAttribute('tabindex', tab === target ? '0' : '-1'))
        target.focus()
      }
      const onFocusout = (event: FocusEvent) => {
        if (!bar.contains(event.relatedTarget as Node | null)) this.sync()
      }
      bar.addEventListener('click', onClick)
      bar.addEventListener('keydown', onKeydown)
      bar.addEventListener('focusout', onFocusout)
      stopListening = () => {
        bar.removeEventListener('click', onClick)
        bar.removeEventListener('keydown', onKeydown)
        bar.removeEventListener('focusout', onFocusout)
      }

      this.sync()
      if (indicator) {
        // Tab widths change when a web font arrives or the bar resizes: place the indicator again.
        const chosen = () => (this.value == null ? -1 : keys.indexOf(this.value))
        if (typeof ResizeObserver === 'function') {
          const observer = new ResizeObserver(() => place(chosen()))
          observer.observe(bar)
          tabs().forEach((tab) => observer.observe(tab))
          stopObserving = () => observer.disconnect()
        }
        // The first placement has no transition; later moves do.
        if (typeof requestAnimationFrame === 'function') frame = requestAnimationFrame(() => indicator?.setAttribute('data-ready', ''))
      }
      this.$watch('value', () => this.sync())
    },

    /** Write the state to the markup: chosen tab, tab stop, visible panel. */
    sync(this: { value: string | null }) {
      if (!list) return
      const all = tabs()
      const chosen = this.value == null ? -1 : keys.indexOf(this.value)
      // One tab stop: the chosen tab, or the first enabled one when nothing is chosen.
      const stop = chosen >= 0 && !disabled(chosen) ? chosen : all.findIndex((_, index) => !disabled(index))
      all.forEach((tab, index) => {
        tab.setAttribute('aria-selected', index === chosen ? 'true' : 'false')
        tab.setAttribute('tabindex', index === stop ? '0' : '-1')
        const panel = tab.getAttribute('aria-controls') ? document.getElementById(tab.getAttribute('aria-controls')!) : null
        if (!panel) return
        panel.hidden = index !== chosen
        panel.setAttribute('tabindex', index === chosen ? '0' : '-1')
      })
      place(chosen)
    },

    select(this: Magics & { value: string | null; sync(): void }, index: number, focus = false) {
      const next = keys[index]
      if (next === undefined || disabled(index)) return
      if (next !== this.value) {
        this.value = next
        this.sync()
        this.$dispatch('change', next)
      }
      if (focus) tabs()[index]?.focus()
    },

    destroy() {
      if (typeof cancelAnimationFrame === 'function') cancelAnimationFrame(frame)
      stopListening?.()
      stopObserving?.()
      stopListening = stopObserving = null
      list = indicator = null
    },
  }
}
