import { createCarousel, type Carousel } from '@ispa-tech/element-core'

export type CarouselOptions = {
  loop?: boolean
  autoplay?: boolean
  /** Milliseconds between automatic moves. Default 5000. */
  interval?: number
  /** The slide shown first (0-based). */
  start?: number
}

/**
 * `x-data="ispaCarousel({ loop, autoplay, interval })"` on the root of a `<x-ispa::carousel>`. The root holds
 * `data-slide-label` ("Slide {n} of {total}") and `data-go-label` ("Go to slide {n}") written by the server in the
 * page language, and a `[data-part="viewport"]` whose children are the slides. Names every slide, counts them, and
 * keeps `active`, `total` and `playing` for the arrows, dots and pause button. Raises `ispa-change` (detail
 * `{ index }`) on the root.
 */
export function ispaCarousel(options: CarouselOptions = {}) {
  let carousel: Carousel | null = null
  // `$el` inside an event handler is the element that handled the event, so the root is kept from `init`.
  let root: HTMLElement | null = null
  const fill = (template: string, vars: Record<string, number>) =>
    Object.entries(vars).reduce((out, [name, value]) => out.replace(`{${name}}`, String(value)), template)
  return {
    active: 0,
    total: 0,
    positions: 0,
    status: '',
    playing: false,
    end: false,
    init(this: { $el: HTMLElement; active: number; total: number; positions: number; status: string; playing: boolean; end: boolean }) {
      const self = this
      root = this.$el
      const viewport = root.querySelector<HTMLElement>('[data-part="viewport"]')
      if (!viewport) return
      const slides = [...viewport.children] as HTMLElement[]
      const template = root.dataset.slideLabel ?? 'Slide {n} of {total}'
      slides.forEach((slide, i) => slide.setAttribute('aria-label', fill(template, { n: i + 1, total: slides.length })))
      this.total = slides.length
      if (!slides.length) return
      carousel = createCarousel(viewport, {
        loop: options.loop ?? false,
        autoplay: options.autoplay ?? false,
        interval: options.interval ?? 5000,
        start: options.start,
        onLayout() {
          self.positions = carousel?.positions ?? 0
          self.end = carousel?.atEnd ?? false
        },
        onChange(index) {
          self.active = index
          self.end = carousel?.atEnd ?? false
          // Said only while nothing moves by itself.
          self.status = self.playing ? '' : fill(template, { n: index + 1, total: self.total })
          root?.dispatchEvent(new CustomEvent('ispa-change', { detail: { index }, bubbles: true }))
        },
      })
      this.active = carousel.index
      this.positions = carousel.positions
      this.end = carousel.atEnd
      this.playing = carousel.playing
    },
    get atStart(): boolean {
      return !options.loop && this.active <= 0
    },
    get atEnd(): boolean {
      return !options.loop && (this.active >= this.total - 1 || this.end)
    },
    goLabel(n: number): string {
      return fill(root?.dataset.goLabel ?? 'Go to slide {n}', { n })
    },
    next() {
      carousel?.next()
    },
    prev() {
      carousel?.prev()
    },
    goTo(index: number) {
      carousel?.goTo(index)
    },
    toggle(this: { playing: boolean }) {
      if (!carousel) return
      if (this.playing) carousel.pause()
      else carousel.play()
      this.playing = carousel.playing
    },
    key(event: KeyboardEvent) {
      // Keys typed in a field, a select or a slider inside a slide are theirs.
      if (!carousel || event.target !== event.currentTarget) return
      if (event.key === 'ArrowRight') carousel.next()
      else if (event.key === 'ArrowLeft') carousel.prev()
      else if (event.key === 'Home') carousel.goTo(0)
      else if (event.key === 'End') carousel.goTo(this.total - 1)
      else return
      event.preventDefault()
    },
    destroy() {
      carousel?.destroy()
    },
  }
}
