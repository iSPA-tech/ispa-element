import { prefersReducedMotion } from './motion.ts'

export type CarouselOptions = {
  /** Wrap `next` and `prev` at the ends. */
  loop: boolean
  /** Advance by itself. Never starts under reduced motion, and holds still while it is on. */
  autoplay: boolean
  /** Milliseconds between automatic moves. */
  interval: number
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
  /** True while the last slide is in view, so the next arrow has nowhere to go (several slides per view). */
  readonly atEnd: boolean
  readonly playing: boolean
  destroy(): void
}

/**
 * Control a scroll-snap strip: the slides are the direct children of `viewport`. The active slide is the one at least
 * 60% visible (an IntersectionObserver), so a swipe, a wheel, the keyboard and the buttons all agree. Moves use
 * `scrollTo` and are instant under reduced motion. Autoplay waits while the pointer or focus is inside the carousel
 * (the viewport's parent), while the document is hidden and while reduced motion is on (read again at every step, so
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
  // The slides that are mostly in view: the first of them is the active one.
  const visible = new Set<number>()

  const setIndex = (next: number) => {
    if (next === index) return
    index = next
    opts.onChange(index)
  }

  const goTo = (target: number) => {
    const list = slides()
    if (!list.length) return
    const at = Math.min(Math.max(target, 0), list.length - 1)
    viewport.scrollTo({ left: list[at]!.offsetLeft, behavior: prefersReducedMotion() ? 'instant' : 'smooth' })
    setIndex(at)
  }
  const step = (by: 1 | -1) => {
    const count = slides().length
    if (!count) return
    const target = index + by
    if (target < 0 || target >= count) {
      if (opts.loop) goTo(by === 1 ? 0 : count - 1)
      return
    }
    goTo(target)
  }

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
            if (visible.size) setIndex(Math.min(...visible))
          },
          { root: viewport, threshold: 0.6 },
        )
  for (const slide of slides()) observer?.observe(slide)

  const tick = () => {
    const count = slides().length
    if (!playing || hovered || focused || document.hidden || count < 2 || prefersReducedMotion()) return
    // With several slides in view the end comes before the last index: wrap once the last slide is in view.
    goTo(visible.has(count - 1) ? 0 : (index + 1) % count)
  }
  const arm = () => {
    if (timer === null) timer = setInterval(tick, opts.interval)
  }
  const clear = () => {
    if (timer !== null) clearInterval(timer)
    timer = null
  }

  const onEnter = () => (hovered = true)
  const onLeave = () => (hovered = false)
  const onFocusIn = () => (focused = true)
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
    get atEnd() {
      const count = slides().length
      return count > 0 && visible.has(count - 1)
    },
    get playing() {
      return playing
    },
    destroy() {
      playing = false
      clear()
      observer?.disconnect()
      host.removeEventListener('mouseenter', onEnter)
      host.removeEventListener('mouseleave', onLeave)
      host.removeEventListener('focusin', onFocusIn)
      host.removeEventListener('focusout', onFocusOut)
    },
  }
}
