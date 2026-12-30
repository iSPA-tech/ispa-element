/**
 * @internal Not part of the public API: it is here for the adapters, and may change or go without a release note.
 *
 * A browser that opens a page again (Back, and in Firefox a reload) puts back what the person had in the fields, and sends no event for it.
 * Firefox and Safari do that before the scripts run; Chromium does it after them, between `DOMContentLoaded` and `pageshow`. `take` runs once
 * the values are there, more than once on a slow page, so it has to give the same result each time. It does not run any more once the person
 * has changed something in `root`, nor for what starts on a page that is loaded already: there the values are in the fields from the start.
 */
export function onRestored(root: Element, take: () => void): () => void {
  const page = performance.getEntriesByType?.('navigation')[0] as PerformanceNavigationTiming | undefined
  // During `load` the state is "complete" already, and `pageshow` is still to come.
  if (document.readyState === 'complete' && page?.loadEventEnd !== 0) return () => {}
  const events = new AbortController()
  const { signal } = events
  const later = () => void setTimeout(() => signal.aborted || take())
  const drawn = () => void requestAnimationFrame(later)
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', drawn, { once: true, signal })
  else drawn()
  addEventListener('pageshow', later, { once: true, signal })
  root.addEventListener('input', (event) => event.isTrusted && events.abort(), { capture: true, signal })
  return () => events.abort()
}
