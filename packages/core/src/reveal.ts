import { prefersReducedMotion } from './motion.ts'

export type RevealOptions = {
  /** Share of the element that must be on screen, 0..1. Default 0: the first visible pixel reveals it. */
  threshold?: number
  /** Stop after the first reveal. Default true. With false, `onReveal` runs on every entry into the viewport. */
  once?: boolean
  onReveal: (el: Element) => void
}

/**
 * Call `onReveal` when `el` scrolls into the viewport, for entrance effects on site pages.
 *
 * The element is revealed at once, with no observer, when it is already on screen, when the user asked for
 * reduced motion, or when IntersectionObserver is missing. So content is never left waiting in its hidden state.
 * An element taller than the viewport cannot reach a high threshold; it is revealed when it covers that share of
 * the viewport instead.
 * Returns a function that stops observing; call it when the element is removed.
 */
export function observeReveal(el: Element, opts: RevealOptions): () => void {
  const { threshold = 0, once = true, onReveal } = opts
  const view = el.ownerDocument.defaultView
  if (!view || prefersReducedMotion(view) || typeof IntersectionObserver !== 'function') {
    onReveal(el)
    return () => {}
  }

  const rect = el.getBoundingClientRect()
  const onScreen = rect.bottom > 0 && rect.right > 0 && rect.top < view.innerHeight && rect.left < view.innerWidth
  if (onScreen) {
    onReveal(el)
    if (once) return () => {}
  }

  let stopped = false
  const stop = () => {
    stopped = true
    observer.disconnect()
  }
  // With `once: false` an element that started on screen has been revealed already; skip the observer's first report.
  let inside = onScreen
  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (stopped) return
        const enough =
          entry.isIntersecting &&
          (entry.intersectionRatio >= threshold ||
            (entry.rootBounds != null && entry.intersectionRect.height >= entry.rootBounds.height * threshold))
        if (enough && !inside) {
          onReveal(el)
          if (once) return stop()
        }
        inside = enough
      }
    },
    { threshold: threshold > 0 ? [0, threshold] : 0 },
  )
  observer.observe(el)
  return stop
}
