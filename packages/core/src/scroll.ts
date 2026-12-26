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


/**
 * Scroll to the top of the page (instantly under reduced motion, smoothly otherwise), then move keyboard focus to `main`
 * (to the body without one), so the next Tab reaches its first control, not what follows the button. The first control
 * itself is not focused: it can be a search field, which opens the keyboard of a phone, or hidden, which takes no focus.
 */
export function scrollToTop(): void {
  window.scrollTo({ top: 0, behavior: prefersReducedMotion() ? 'auto' : 'smooth' })
  focusMain()
}

/**
 * Call before `root` is hidden or removed. When it holds the focus, give the focus back to `previous` (where it was
 * before it came in), else to `main`, so a keyboard user is not dropped at the start of the page.
 */
export function releaseFocus(root: Element, previous?: HTMLElement | null): void {
  if (!root.contains(document.activeElement)) return
  if (previous?.isConnected && !root.contains(previous) && previous !== document.body) previous.focus({ preventScroll: true })
  else focusMain()
}

function focusMain(): void {
  const scope = document.querySelector('main') ?? document.body
  if (scope.tabIndex < 0) scope.setAttribute('tabindex', '-1')
  // The page as a whole needs no ring; the next Tab shows one on a control.
  scope.style.outline = 'none'
  scope.focus({ preventScroll: true })
}
