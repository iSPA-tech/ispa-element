import { prefersReducedMotion } from './motion.ts'

export type CarouselOptions = {
  /** Wrap `next` and `prev` at the ends. */
  loop: boolean
  /** Advance by itself. Never starts under reduced motion, and holds still while it is on. */
  autoplay: boolean
  /** Milliseconds between automatic moves, 500 at least. */
  interval: number
  /** The slide shown first: scrolled to at once, without a report. */
  start?: number
  /** Called when the strip changes size or other slides are in view, so `positions` and `atEnd` can be read again. */
  onLayout?: () => void
  /** Called when the active slide changes. */
  onChange: (index: number) => void
}

export type Carousel = {
  goTo(index: number): void
  next(): void
  prev(): void
  play(): void
  pause(): void
  readonly index: number
  /** How many slides can lead the view: fewer than the slides when several are in view. */
  readonly positions: number
  /** True while the last slide is in view, so the next arrow has nowhere to go (several slides per view). */
  readonly atEnd: boolean
  readonly playing: boolean
  destroy(): void
}

/**
 * Control a scroll-snap strip: the slides are the direct children of `viewport`. The active slide is the one at least
 * 60% visible (an IntersectionObserver), so a swipe, a wheel, the keyboard and the buttons all agree. Moves use
 * `scrollTo` and are instant under reduced motion. A move stops at the last slide that can lead the view, and the
 * slides passed on the way are not reported until it arrives or the visitor takes the strip over. Autoplay waits while the pointer or focus is inside the carousel
 * (the viewport's parent; the pause button, `data-part="pause"`, does not count), while the document is hidden and while reduced motion is on (read again at every step, so
 * turning it on after the start holds the slide still); it wraps at the end and never starts under reduced motion.
 */
export function createCarousel(viewport: HTMLElement, opts: CarouselOptions): Carousel {
  const slides = () => [...viewport.children] as HTMLElement[]
  const host = viewport.parentElement ?? viewport
  let index = 0
  let playing = false
  let hovered = false
  let focused = false
  let timer: ReturnType<typeof setInterval> | null = null
  // The target of a smooth move that has not arrived yet.
  let pending: number | null = null
  // The slides that are mostly in view: the first of them is the active one.
  const visible = new Set<number>()

  const setIndex = (next: number) => {
    if (next === index) return
    index = next
    opts.onChange(index)
  }

  // The last slide that can lead the view. A strip that has no size yet counts every slide.
  const last = () => {
    const list = slides()
    if (!viewport.clientWidth) return list.length - 1
    const room = viewport.scrollWidth - viewport.clientWidth + 2
    let at = 0
    while (at + 1 < list.length && list[at + 1]!.offsetLeft - list[0]!.offsetLeft <= room) at++
    return at
  }
  const scroll = (at: number, instant: boolean) =>
    viewport.scrollTo({ left: slides()[at]!.offsetLeft, behavior: instant || prefersReducedMotion() ? 'instant' : 'smooth' })
  const clamp = (target: number) => Math.min(Math.max(target, 0), last())

  const goTo = (target: number) => {
    if (!slides().length) return
    const at = clamp(target)
    pending = prefersReducedMotion() || (visible.size && Math.min(...visible) === at) ? null : at
    scroll(at, false)
    setIndex(at)
  }
  const step = (by: 1 | -1) => {
    if (!slides().length) return
    const end = last()
    const target = index + by
    if (target < 0 || target > end) {
      if (opts.loop) goTo(by === 1 ? 0 : end)
      return
    }
    goTo(target)
  }
  // The visitor's own scroll ends a move: from here the slides in view are reported again.
  const takeOver = () => (pending = null)
  const onScrollEnd = () => {
    pending = null
    if (visible.size) setIndex(Math.min(...visible))
  }
  const takeOverEvents = ['pointerdown', 'wheel', 'touchstart']
  for (const type of takeOverEvents) viewport.addEventListener(type, takeOver, { passive: true })
  viewport.addEventListener('scrollend', onScrollEnd)

  const observer =
    typeof IntersectionObserver === 'undefined'
      ? null
      : new IntersectionObserver(
          (entries) => {
            const list = slides()
            for (const entry of entries) {
              const at = list.indexOf(entry.target as HTMLElement)
              if (at === -1) continue
              // A slide leaving the viewport also reports (still intersecting, below the threshold): only a mostly visible one counts.
              if (entry.isIntersecting && entry.intersectionRatio >= 0.59) visible.add(at)
              else visible.delete(at)
            }
            // The slides can move without a new index: styles that arrive late, a tab that opens.
            opts.onLayout?.()
            if (!visible.size) return
            const first = Math.min(...visible)
            if (pending !== null && first !== pending) return
            pending = null
            setIndex(first)
          },
          { root: viewport, threshold: 0.6 },
        )
  for (const slide of slides()) observer?.observe(slide)
  const resize = opts.onLayout && typeof ResizeObserver !== 'undefined' ? new ResizeObserver(() => opts.onLayout!()) : null
  resize?.observe(viewport)
  if (opts.start && slides().length) {
    index = clamp(opts.start)
    scroll(index, true)
  }

  // The pause button does not hold autoplay: after Play is pressed the pointer and the focus are still on it.
  const control = (el: Element | null) => !!el && !viewport.contains(el) && !!el.closest('[data-part="pause"]')

  const tick = () => {
    const count = slides().length
    const onControl = control(host.querySelector('[data-part="pause"]:hover'))
    if (!playing || (hovered && !onControl) || focused || document.hidden || count < 2 || prefersReducedMotion()) return
    // With several slides in view the end comes before the last index: wrap once the last slide is in view.
    goTo(visible.has(count - 1) || index >= last() ? 0 : index + 1)
  }
  const arm = () => {
    if (timer === null) timer = setInterval(tick, Math.max(500, opts.interval))
  }
  const clear = () => {
    if (timer !== null) clearInterval(timer)
    timer = null
  }

  const onEnter = () => (hovered = true)
  const onLeave = () => (hovered = false)
  const onFocusIn = (event: Event) => (focused = !control(event.target as Element))
  const onFocusOut = () => (focused = false)
  host.addEventListener('mouseenter', onEnter)
  host.addEventListener('mouseleave', onLeave)
  host.addEventListener('focusin', onFocusIn)
  host.addEventListener('focusout', onFocusOut)

  const play = () => {
    if (playing || prefersReducedMotion()) return
    playing = true
    arm()
  }
  if (opts.autoplay) play()

  return {
    goTo,
    next: () => step(1),
    prev: () => step(-1),
    play,
    pause() {
      playing = false
      clear()
    },
    get index() {
      return index
    },
    get positions() {
      return slides().length ? last() + 1 : 0
    },
    get atEnd() {
      const count = slides().length
      return count > 0 && (visible.has(count - 1) || index >= last())
    },
    get playing() {
      return playing
    },
    destroy() {
      playing = false
      clear()
      observer?.disconnect()
      resize?.disconnect()
      for (const type of takeOverEvents) viewport.removeEventListener(type, takeOver)
      viewport.removeEventListener('scrollend', onScrollEnd)
      host.removeEventListener('mouseenter', onEnter)
      host.removeEventListener('mouseleave', onLeave)
      host.removeEventListener('focusin', onFocusIn)
      host.removeEventListener('focusout', onFocusOut)
    },
  }
}
