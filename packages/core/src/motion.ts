/** True when the user asked the OS for reduced motion. Safe where matchMedia is missing (returns false). */
export function prefersReducedMotion(win: Window = window): boolean {
  return win.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false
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
