import { REVEAL_EVENT, createRotator, moveIndicator, panelIndexOf, prefersReducedMotion, rovingKeys, type IndicatorBox, type Rotator } from '@ispa-tech/element-core'
import type { Magics } from './types.ts'

export type TabsOptions = {
  /** The key of the chosen tab, or null when none is chosen. */
  value?: string | null
  /** The key of each tab, in the order of the `[role="tab"]` links. Default: each tab's `data-key`. */
  keys?: string[]
  /** Choose the next tab by itself. The markup holds a hidden `[data-part="autoplay"]` button and a hidden `[data-part="timer"]` in each tab. */
  autoplay?: boolean
  /** Milliseconds each tab stays chosen under autoplay. Default 6000. */
  interval?: number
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
 * the next one (`--x`, `--w` and `--sx`, as in `i-tabs`), and the bar gets `data-sliding` so the tabs drop their own
 * underline. Without the switch nothing changes.
 *
 * Autoplay (`autoplay: true`): the script shows the pause button and the timer of the chosen tab (never under reduced
 * motion, when they stay hidden and nothing moves), then chooses the next enabled tab every `interval` ms. A click or a
 * key press on the bar stops it for good; the button pauses it and starts it again. It waits while the pointer is over
 * a panel or the focus is inside it, and while the page is in the background.
 */
export function ispaTabs(options: TabsOptions = {}) {
  // DOM nodes live in plain variables: Alpine makes component state reactive, and a proxied node breaks native calls.
  let root: HTMLElement | null = null
  let list: HTMLElement | null = null
  let indicator: HTMLElement | null = null
  // Where the indicator was last put: the start of the next move.
  let last: IndicatorBox | null = null
  let keys: string[] = []
  let stopListening: (() => void) | null = null
  let stopObserving: (() => void) | null = null
  let frame = 0
  let stopAutoplay: (() => void) | null = null

  const tabs = () => Array.from(list?.querySelectorAll<HTMLElement>('[role="tab"]') ?? [])
  const disabled = (index: number) => tabs()[index]?.getAttribute('aria-disabled') === 'true'
  /** The position of the chosen tab. Keys compare as text; a key that matches no tab gives the first enabled one, null gives none. */
  const indexOfValue = (value: unknown) => {
    if (value === null || value === undefined) return -1
    const at = keys.indexOf(String(value))
    return at >= 0 ? at : tabs().findIndex((_, index) => !disabled(index))
  }

  /** Show the indicator under the chosen tab while the expressive layer is on; hide it otherwise. */
  function place(chosen: number) {
    if (!list || !indicator) return
    const reduce = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches
    const on = !reduce && list.closest('[data-motion="expressive"]') != null
    list.toggleAttribute('data-sliding', on)
    const tab = on ? tabs()[chosen] : undefined
    indicator.hidden = !tab
    if (!tab) {
      last = null
      return
    }
    // The bar is `relative`, so a tab's offset is measured from the bar, as in i-tabs.
    const next = { offset: tab.offsetLeft, size: tab.offsetWidth }
    // The line has the tab's real width; the scale only plays the change.
    moveIndicator(indicator, last, next, { offset: '--x', size: '--w', scale: '--sx' })
    last = next
  }

  return {
    value: options.value ?? null,

    init(this: Magics & { value: string | null; sync(): void; select(index: number, focus?: boolean): void }) {
      // The own bar comes first in the root; a tabs element inside a panel has its own `x-data` and its own bar.
      const el = this.$el
      root = el
      list = el.querySelector<HTMLElement>('[role="tablist"]')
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
      // A field inside an inactive tab raises `ispa:reveal` (the form's error summary does): choose the tab that holds it.
      const onReveal = (event: Event) => {
        const index = panelIndexOf(el, event.target, '[role="tabpanel"]')
        if (index >= 0) this.select(index)
      }
      bar.addEventListener('click', onClick)
      bar.addEventListener('keydown', onKeydown)
      bar.addEventListener('focusout', onFocusout)
      el.addEventListener(REVEAL_EVENT, onReveal)
      stopListening = () => {
        bar.removeEventListener('click', onClick)
        bar.removeEventListener('keydown', onKeydown)
        bar.removeEventListener('focusout', onFocusout)
        el.removeEventListener(REVEAL_EVENT, onReveal)
      }

      this.sync()
      if (indicator) {
        // Tab widths change when a web font arrives or the bar resizes: place the indicator again.
        const chosen = () => indexOfValue(this.value)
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
      if (options.autoplay) stopAutoplay = autoplay(this, bar, () => keys, () => tabs(), disabled, options.interval ?? 6000)
    },

    /** Write the state to the markup: chosen tab, tab stop, visible panel. */
    sync(this: { value: string | null }) {
      if (!list) return
      const all = tabs()
      const chosen = indexOfValue(this.value)
      // Looked up inside the root first: a fragment added to the page may repeat an id that is on the page already.
      const panels = Array.from(root?.querySelectorAll<HTMLElement>('[role="tabpanel"]') ?? [])
      // One tab stop: the chosen tab, or the first enabled one when nothing is chosen.
      const stop = chosen >= 0 && !disabled(chosen) ? chosen : all.findIndex((_, index) => !disabled(index))
      all.forEach((tab, index) => {
        tab.setAttribute('aria-selected', index === chosen ? 'true' : 'false')
        tab.setAttribute('tabindex', index === stop ? '0' : '-1')
        const id = tab.getAttribute('aria-controls')
        const panel = id ? (panels.find((el) => el.id === id) ?? document.getElementById(id)) : null
        if (!panel) return
        panel.hidden = index !== chosen
        panel.setAttribute('tabindex', index === chosen ? '0' : '-1')
      })
      place(chosen)
    },

    select(this: Magics & { value: string | null; sync(): void }, index: number, focus = false) {
      const next = keys[index]
      if (next === undefined || disabled(index)) return
      if (next !== (this.value === null ? null : String(this.value))) {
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
      stopAutoplay?.()
      stopListening = stopObserving = stopAutoplay = null
      root = list = indicator = null
    },
  }
}

type Host = { $el: HTMLElement; value: string | null; select(index: number): void }

/** The autoplay half of `ispaTabs`: returns the cleanup. */
function autoplay(host: Host, bar: HTMLElement, getKeys: () => string[], getTabs: () => HTMLElement[], disabled: (index: number) => boolean, interval: number): () => void {
  const root = host.$el
  const button = root.querySelector<HTMLButtonElement>('[data-part="autoplay"]')
  if (!button || prefersReducedMotion()) return () => {}
  const panels = Array.from(root.children).filter((el): el is HTMLElement => el.getAttribute('role') === 'tabpanel')
  const play = button.querySelector<SVGElement>('[data-icon="play"]')
  const pause = button.querySelector<SVGElement>('[data-icon="pause"]')
  let rotator: Rotator | null = null
  let stopped = false
  let manual = false
  let hovering = false
  let focused = false
  const paused = () => stopped || manual

  /** Show the timer of the chosen tab (and restart its animation), or hide every timer. */
  function timer(on: boolean) {
    getTabs().forEach((tab, index) => {
      const bar = tab.querySelector<HTMLElement>('[data-part="timer"]')
      if (!bar) return
      const show = on && getKeys().indexOf(String(host.value ?? '')) === index
      bar.hidden = true
      if (show) {
        bar.style.setProperty('--tab-interval', `${interval}ms`)
        // Hidden first, so showing it starts the animation again.
        void bar.offsetWidth
        bar.hidden = false
      }
    })
  }
  function label() {
    const off = paused()
    button!.setAttribute('aria-pressed', off ? 'true' : 'false')
    button!.setAttribute('aria-label', (off ? button!.dataset.playLabel : button!.dataset.pauseLabel) ?? button!.getAttribute('aria-label') ?? '')
    if (play) play.style.display = off ? '' : 'none'
    if (pause) pause.style.display = off ? 'none' : ''
  }
  function halt() {
    rotator?.stop()
    rotator = null
    timer(false)
  }
  function begin() {
    halt()
    if (paused() || hovering || focused) return
    const all = getKeys()
    const enabled = all.filter((_, index) => !disabled(index))
    const at = enabled.indexOf(String(host.value ?? ''))
    // The rotator steps from its first word, so the chosen tab goes first.
    const words = at > 0 ? [...enabled.slice(at), ...enabled.slice(0, at)] : enabled
    rotator = createRotator(words, {
      interval: Math.max(500, interval),
      onChange: (index) => {
        host.select(all.indexOf(words[index]!))
        timer(true)
      },
    })
    rotator.start()
    if (rotator.running && !document.hidden) timer(true)
  }
  const stopForGood = () => {
    if (stopped) return
    stopped = true
    halt()
    label()
  }
  const onToggle = () => {
    if (paused()) {
      stopped = false
      manual = false
      begin()
    } else {
      manual = true
      halt()
    }
    label()
  }
  const onVisibility = () => {
    if (!rotator?.running) return
    timer(!document.hidden)
  }
  const enter = () => ((hovering = true), begin())
  const leave = () => ((hovering = false), begin())
  const focusIn = () => ((focused = true), begin())
  const focusOut = (event: FocusEvent) => {
    if ((event.currentTarget as HTMLElement).contains(event.relatedTarget as Node | null)) return
    focused = false
    begin()
  }

  button.hidden = false
  label()
  bar.addEventListener('click', stopForGood)
  bar.addEventListener('keydown', stopForGood)
  // A tab chosen because a field in it must be shown stays chosen.
  root.addEventListener(REVEAL_EVENT, stopForGood)
  button.addEventListener('click', onToggle)
  document.addEventListener('visibilitychange', onVisibility)
  for (const panel of panels) {
    panel.addEventListener('pointerenter', enter)
    panel.addEventListener('pointerleave', leave)
    panel.addEventListener('focusin', focusIn)
    panel.addEventListener('focusout', focusOut)
  }
  begin()
  return () => {
    halt()
    bar.removeEventListener('click', stopForGood)
    bar.removeEventListener('keydown', stopForGood)
    root.removeEventListener(REVEAL_EVENT, stopForGood)
    button.removeEventListener('click', onToggle)
    document.removeEventListener('visibilitychange', onVisibility)
    for (const panel of panels) {
      panel.removeEventListener('pointerenter', enter)
      panel.removeEventListener('pointerleave', leave)
      panel.removeEventListener('focusin', focusIn)
      panel.removeEventListener('focusout', focusOut)
    }
  }
}
