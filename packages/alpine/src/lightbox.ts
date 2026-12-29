import { keepFocus, nextZoom, swipeDirection, wrapIndex } from '@ispa-tech/element-core'
import { lockBodyScroll } from './dialog.ts'
import { onEscape, openLayer } from './layers.ts'

type Entry = { src: string; alt: string; caption: string }

/**
 * `x-data="ispaLightbox()"` on the root of a `<x-ispa::lightbox>`. The pictures are the `a[data-part="thumbnail"]`
 * links (the full file in `href`, the alt text on the inner `img`, an optional `data-caption`), and the root holds
 * `data-counter-label` ("{n} of {total}"). The root's `<dialog data-part="dialog">` opens with `showModal()` (the
 * page behind is inert), the page scroll is locked once, and focus returns to the thumbnail that opened it. The full
 * `src` is bound only after opening. Raises `ispa-open` and `ispa-close` on the root.
 */
export function ispaLightbox() {
  let root: HTMLElement | null = null
  let dialog: HTMLDialogElement | null = null
  let returnTo: HTMLElement | null = null
  let giveBack: ReturnType<typeof keepFocus> | null = null
  let unlock: (() => void) | null = null
  let leaveLayer: (() => void) | null = null
  let start: { x: number; y: number } | null = null
  let swiped = false
  let pressed: EventTarget | null = null
  const entries = (): Entry[] =>
    [...(root?.querySelectorAll<HTMLAnchorElement>('a[data-part="thumbnail"]') ?? [])].map((a) => ({
      // `data-src` when the address may not be a link (a `data:` picture).
      src: a.getAttribute('href') ?? a.dataset.src ?? '',
      alt: a.querySelector('img')?.getAttribute('alt') ?? '',
      caption: a.dataset.caption ?? '',
    }))
  const isMask = (target: EventTarget | null) => target === dialog || (target instanceof HTMLElement && target.hasAttribute('data-mask'))

  return {
    current: null as number | null,
    zoom: 1,
    origin: '50% 50%',
    init(this: { $el: HTMLElement }) {
      root = this.$el
      dialog = root.querySelector<HTMLDialogElement>('[data-part="dialog"]')
    },
    get entry(): Entry | null {
      return this.current === null ? null : (entries()[this.current] ?? null)
    },
    get src(): string | null {
      return this.entry?.src ?? null
    },
    get alt(): string {
      return this.entry?.alt ?? ''
    },
    get caption(): string {
      return this.entry?.caption ?? ''
    },
    get name(): string {
      return this.caption || this.alt
    },
    get counter(): string {
      if (this.current === null) return ''
      return (root?.dataset.counterLabel ?? '{n} of {total}').replace('{n}', String(this.current + 1)).replace('{total}', String(entries().length))
    },
    /** Click handler of a thumbnail: keep the browser from following the link, then open picture `index`. */
    openFrom(this: { open: (i: number) => void }, event: MouseEvent, index: number) {
      // The thumbnail is a real link: a click with a modifier key opens it in a new tab or window, or saves it.
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
      event.preventDefault()
      returnTo = event.currentTarget instanceof HTMLElement ? event.currentTarget : null
      returnTo?.focus()
      this.open(index)
    },
    open(this: { current: number | null; zoom: number; origin: string; close: () => void }, index: number) {
      if (!dialog || !entries()[index]) return
      this.current = index
      this.zoom = 1
      this.origin = '50% 50%'
      if (!dialog.hasAttribute('open')) {
        giveBack = keepFocus(dialog, returnTo ?? undefined)
        returnTo = null
        dialog.showModal()
        unlock = lockBodyScroll()
        // On the layer stack, so Escape closes the lightbox and not the modal it was opened from.
        const leave = openLayer(dialog)
        const stop = onEscape(dialog, () => this.close())
        leaveLayer = () => {
          stop()
          leave()
        }
        root?.dispatchEvent(new CustomEvent('ispa-open', { detail: { index }, bubbles: true }))
      }
    },
    close(this: { current: number | null; zoom: number }) {
      if (!dialog?.hasAttribute('open')) return
      this.current = null
      this.zoom = 1
      dialog.close()
      leaveLayer?.()
      unlock?.()
      leaveLayer = unlock = null
      giveBack?.()
      giveBack = null
      root?.dispatchEvent(new CustomEvent('ispa-close', { bubbles: true }))
    },
    move(this: { current: number | null; zoom: number; origin: string }, by: number) {
      const total = entries().length
      if (this.current === null || total < 2) return
      this.current = wrapIndex(this.current + by, total)
      this.zoom = 1
      this.origin = '50% 50%'
    },
    toggleZoom(this: { zoom: number }) {
      this.zoom = nextZoom(this.zoom)
    },
    key(this: { move: (by: number) => void; zoom: number }, event: KeyboardEvent) {
      if (event.key === 'ArrowRight') this.move(1)
      else if (event.key === 'ArrowLeft') this.move(-1)
      else if (event.key === '+' || event.key === '=') this.zoom = 2
      else if (event.key === '-') this.zoom = 1
      else return
      event.preventDefault()
    },
    // The browser would close the dialog on Escape behind the page's back: it is prevented and handled here.
    onCancel(this: { close: () => void }, event: Event) {
      event.preventDefault()
      this.close()
    },
    onMousedown(event: MouseEvent) {
      pressed = event.target
    },
    onMaskClick(this: { close: () => void }, event: MouseEvent) {
      const began = pressed
      pressed = null
      if (!isMask(event.target) || (began !== null && !isMask(began))) return
      this.close()
    },
    onDown(event: PointerEvent) {
      start = { x: event.clientX, y: event.clientY }
      swiped = false
    },
    onUp(this: { move: (by: number) => void }, event: PointerEvent) {
      if (!start) return
      const direction = swipeDirection(event.clientX - start.x, event.clientY - start.y)
      start = null
      if (direction !== 0) {
        swiped = true
        this.move(direction)
      }
    },
    onImageClick(this: { zoom: number }) {
      if (swiped) {
        swiped = false
        return
      }
      this.zoom = nextZoom(this.zoom)
    },
    onMove(this: { zoom: number; origin: string }, event: PointerEvent) {
      if (this.zoom === 1) return
      const rect = (event.currentTarget as HTMLElement).getBoundingClientRect()
      if (!rect.width || !rect.height) return
      this.origin = `${Math.round(((event.clientX - rect.left) / rect.width) * 100)}% ${Math.round(((event.clientY - rect.top) / rect.height) * 100)}%`
    },
    destroy() {
      if (dialog?.hasAttribute('open')) dialog.close()
      leaveLayer?.()
      unlock?.()
      leaveLayer = unlock = null
      giveBack?.(true)
      giveBack = null
    },
  }
}
