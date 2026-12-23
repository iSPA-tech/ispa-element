import { prefersReducedMotion } from './motion.ts'

export type ScrollState = { y: number; progress: number; direction: 'up' | 'down' | 'none' }

const clamp01 = (n: number) => (Number.isFinite(n) ? Math.min(1, Math.max(0, n)) : 0)

function measure(target: Element | null | undefined): number {
  if (target) {
    const rect = target.getBoundingClientRect()
    const total = rect.height - window.innerHeight
    return total > 0 ? clamp01(-rect.top / total) : 0
  }
  const total = document.documentElement.scrollHeight - window.innerHeight
  return total > 0 ? clamp01(window.scrollY / total) : 0
}

/**
 * Report the scroll position, the progress (0..1) and the direction of the last move. Without `target` progress runs
 * through the whole page; with one it runs through that element (0 when its top reaches the top of the viewport, 1 when
 * its bottom reaches the bottom). A page or element that cannot scroll reports 0. One passive `scroll` and `resize`
 * listener, throttled to one call for each animation frame; `onChange` also runs once at the start. With `target`, a scroll
 * of a panel around it counts too (an admin shell scrolls its main area, not the page). Returns the cleanup.
 */
export function observeScroll(onChange: (state: ScrollState) => void, target?: Element | null): () => void {
  let last = window.scrollY
  let frame = 0
  let pending = false
  const report = () => {
    pending = false
    const y = window.scrollY
    const direction = y > last ? 'down' : y < last ? 'up' : 'none'
    last = y
    onChange({ y, progress: measure(target), direction })
  }
  const schedule = (event?: Event) => {
    // The listener captures, so it hears every scroller on the page; only the page and those around the target matter.
    const scroller = event?.target
    if (scroller instanceof Element && scroller !== document.documentElement && !(target && scroller.contains(target))) return
    if (pending) return
    pending = true
    frame = requestAnimationFrame(report)
  }
  window.addEventListener('scroll', schedule, { passive: true, capture: true })
  window.addEventListener('resize', schedule, { passive: true })
  report()
  return () => {
    window.removeEventListener('scroll', schedule, { capture: true })
    window.removeEventListener('resize', schedule)
    if (pending) cancelAnimationFrame(frame)
    pending = false
  }
}

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'

/**
 * Scroll to the top of the page (instantly under reduced motion, smoothly otherwise), then move keyboard focus to the
 * first focusable element of `main` (of the body without one) so the next Tab starts at the top, not where the button was.
 */
export function scrollToTop(): void {
  window.scrollTo({ top: 0, behavior: prefersReducedMotion() ? 'auto' : 'smooth' })
  const scope = document.querySelector('main') ?? document.body
  const first = scope.querySelector<HTMLElement>(FOCUSABLE)
  if (first) first.focus({ preventScroll: true })
  else if (scope instanceof HTMLElement && scope !== document.body) {
    scope.setAttribute('tabindex', '-1')
    scope.focus({ preventScroll: true })
  }
}
