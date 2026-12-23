/** True when the user asked the OS for reduced motion. Safe where matchMedia is missing (returns false). */
export function prefersReducedMotion(win: Window = window): boolean {
  return win.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false
}

/**
 * Report whether the expressive motion layer is on for an element (`data-motion="expressive"` on it or an ancestor, and the
 * OS not asking for reduced motion): once at the start, then whenever the switch or the OS setting changes the answer.
 * Returns the cleanup.
 */
export function watchExpressiveMotion(getElement: () => Element | null, onChange: (on: boolean) => void): () => void {
  let last: boolean | null = null
  const read = () => {
    const on = !prefersReducedMotion() && getElement()?.closest('[data-motion="expressive"]') != null
    if (on === last) return
    last = on
    onChange(on)
  }
  read()
  const query = window.matchMedia?.('(prefers-reduced-motion: reduce)')
  query?.addEventListener?.('change', read)
  const observer = new MutationObserver(read)
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-motion'], subtree: true })
  return () => {
    observer.disconnect()
    query?.removeEventListener?.('change', read)
  }
}

/**
 * Read a duration token from the element's computed style, in milliseconds.
 * `token` may be written with or without the leading `--`. Returns 0 under reduced motion,
 * and 0 when the property is missing or unparsable.
 */
export function readDuration(el: Element, token: string): number {
  const view = el.ownerDocument.defaultView
  if (!view || prefersReducedMotion(view)) return 0
  const name = token.startsWith('--') ? token : `--${token}`
  const raw = view.getComputedStyle(el).getPropertyValue(name).trim()
  const m = raw.match(/^(-?\d*\.?\d+)(ms|s)$/)
  if (!m) return 0
  return m[2] === 's' ? Math.round(parseFloat(m[1]!) * 1000) : parseFloat(m[1]!)
}

/**
 * Seconds one loop of a marquee track takes so its text moves at `speed` pixels a second. A loop moves the track by
 * one copy's width, so a long line takes longer instead of running faster. Returns 0 when the width or the speed is
 * not usable, so the caller keeps its fallback.
 */
export function marqueeSeconds(copyWidth: number, speed: number): number {
  if (!(copyWidth > 0) || !(speed > 0)) return 0
  return Math.round((copyWidth / speed) * 10) / 10
}
