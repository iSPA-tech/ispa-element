type Control = HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
const isBox = (el: Control) => el.type === 'checkbox' || el.type === 'radio'
const controlsOf = (root: Element) => [...(root.matches('input, textarea, select') ? [root as Control] : []), ...root.querySelectorAll<Control>('input:not([type="hidden"]), textarea, select')]
/** What a person can choose from (the options, the limits), and what is chosen. A choice that moves with the first was not made by the browser. */
const stateOf = (el: Control): [frame: string, value: string] => {
  if (el instanceof HTMLSelectElement) return [JSON.stringify(Array.from(el.options, (one) => one.value)), JSON.stringify(Array.from(el.options, (one) => one.selected))]
  return [el instanceof HTMLInputElement ? [el.type, el.min, el.max, el.step].join() : '', isBox(el) ? String((el as HTMLInputElement).checked) : el.value]
}

/** @internal The field of a server's HTML has another value than its markup: a person or a browser was there before the script. */
export function isTouched(el: HTMLInputElement): boolean {
  if (isBox(el)) return el.checked !== el.defaultChecked
  // A range without a value stands in the middle, and one outside its limits at the limit: a new one says where.
  const fresh = document.createElement('input')
  for (const name of ['type', 'min', 'max', 'step', 'value']) if (el.hasAttribute(name)) fresh.setAttribute(name, el.getAttribute(name)!)
  return el.value !== fresh.value
}

/**
 * @internal Not part of the public API: it is here for the adapters, and may change or go without a release note.
 *
 * A browser that opens a page again (Back, and in Firefox a reload) puts back what the person had in the fields, and sends no event for it.
 * Firefox and Safari do that before the scripts run; Chromium does it after them, between `DOMContentLoaded` and `pageshow`.
 *
 * `take` gets the native controls in `root` whose value changed since the last look: at the start, and by `note()` after the component itself or
 * the page wrote to them. A control that is new, or got other options or limits, is only noted. So a value that a control cannot show yet is no change.
 * With `start`, `take` also runs at once with all of them, for a component that writes back what the browser changed before it started.
 *
 * Nothing runs on a page that is opened in the ordinary way. There are no looks for what starts on a page that is loaded already, and none once
 * the person has changed something in `root`.
 */
export function onRestored(root: Element, take: (changed: Element[]) => void, start = false): (() => void) & { note: () => void } {
  const page = performance.getEntriesByType?.('navigation')[0] as PerformanceNavigationTiming | undefined
  const none = Object.assign(() => {}, { note() {} })
  if (page && page.type !== 'back_forward' && page.type !== 'reload') return none
  if (start) take(controlsOf(root))
  // During `load` the state is "complete" already, and `pageshow` is still to come.
  if (document.readyState === 'complete' && page?.loadEventEnd !== 0) return none
  const events = new AbortController()
  const { signal } = events
  let seen = new Map<Element, [string, string]>()
  const note = () => void (seen = new Map(controlsOf(root).map((el) => [el, stateOf(el)])))
  const look = () => {
    if (signal.aborted) return
    const changed = controlsOf(root).filter((el) => {
      const [before, now] = [seen.get(el), stateOf(el)]
      return before && before[0] === now[0] && before[1] !== now[1]
    })
    if (changed.length) take(changed)
    note()
  }
  note()
  const later = () => void setTimeout(look)
  const drawn = () => void requestAnimationFrame(later)
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', drawn, { once: true, signal })
  else drawn()
  addEventListener('pageshow', later, { once: true, signal })
  root.addEventListener('input', (event) => event.isTrusted && events.abort(), { capture: true, signal })
  return Object.assign(() => events.abort(), { note })
}
