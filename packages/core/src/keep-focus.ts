import { focusIsLost, handBack, placeOf, type Place } from './hand-back.ts'
import { invoker, standIns, usePress } from './invoker.ts'
import { enterStack } from './modal-stack.ts'
import { focusMain } from './scroll.ts'

// The modal dialogs that are open, the one on top last, with what can take the focus after each one.
const openers = new Map<HTMLElement, Place>()
// The trigger of each floating panel that has been open.
const triggers = new WeakMap<Element, HTMLElement>()
// What had the focus last. A panel that is taken off the page takes the focus with it, and the page then only knows of the body.
let last: EventTarget | null = null
let following = false

/**
 * Say which control a floating panel (a menu, a popover, a popconfirm) belongs to, each time it opens. A dialog opened from inside the
 * panel then hands the focus back to that control when the panel is gone by the time the dialog closes. Framework-free.
 */
export function ownPanel(panel: Element, trigger: Element | null): void {
  if (!(trigger instanceof HTMLElement)) return
  triggers.set(panel, trigger)
  if (following) return
  following = true
  document.addEventListener('focusin', (event) => void (last = event.target), true)
}

/**
 * What can take the focus back, from the inside out: `opener`, the trigger of the panel it is in, the trigger of the panel that one is in,
 * and so on; then the dialog under this one, and what can take the focus after that. A dialog that a script opens while nothing has the
 * focus has no opener of its own, and starts there.
 */
function outwards(opener: Element | null): HTMLElement[] {
  // The element with the focus was removed a moment ago, together with its panel.
  let at = opener && opener !== document.body ? opener : last instanceof HTMLElement && !last.isConnected ? last : null
  const found = new Set<HTMLElement>()
  while (at instanceof HTMLElement && !found.has(at)) {
    found.add(at)
    let panel: Element | null = at
    while (panel && !triggers.has(panel)) panel = panel.parentElement
    at = panel && triggers.get(panel)!
  }
  const under = [...openers].at(-1)
  if (under) for (const el of [under[0], ...under[1].wanted]) found.add(el)
  return [...found]
}

/**
 * Call it as a modal dialog opens, or just after. It remembers the control that opens it (`invoker`: what has the focus, or the button that was
 * pressed when the browser did not focus it), and makes the dialogs under this one `inert` as long as it is on top (`enterStack`). The returned
 * function undoes both, once, and is called after the dialog has closed.
 *
 * The rule: the focus goes to the nearest of these that takes it: the opener, the trigger of the panel it was in (`ownPanel`), then the same for
 * the dialog under this one. Dialogs may therefore close in any order, also in one update. When none takes it at that moment, it waits
 * beside the opener and moves on to it as soon as it can (`handBack`). A dialog that closes under another one leaves the focus in the one on top.
 *
 * `onlyIfLost` leaves the focus alone where the browser or the page has put it already, unless that is only what had the focus in place of the
 * opener: WebKit gives it to something around a button that is pressed with the mouse, and gives it back there. Framework-free.
 */
export function keepFocus(dialog: HTMLElement, opener: Element | null = invoker(dialog)): (onlyIfLost?: boolean) => void {
  usePress()
  const place = placeOf(outwards(opener))
  // Also for one that is in the list still: it is on top now.
  openers.delete(dialog)
  openers.set(dialog, place)
  const leave = enterStack(dialog)
  let given = false
  return (onlyIfLost = false) => {
    if (given) return
    given = true
    const over = leave()
    // A dialog that opened in the same update may be seen only after this one has closed.
    requestAnimationFrame(() => void (openers.get(dialog) === place && openers.delete(dialog)))
    if (over instanceof HTMLElement) {
      if (focusIsLost()) handBack(placeOf([over]))
      return
    }
    const [first] = place.wanted
    if (!onlyIfLost || focusIsLost() || (first && standIns.get(first) === document.activeElement)) handBack(place)
  }
}

/**
 * Call before `root` (an action bar, an alert) is hidden or removed. When it holds the focus, give the focus back to `previous`, where it was
 * before it came in, by the same rule as after a dialog; else to `main`, so a keyboard user is not dropped at the start of the page.
 */
export function releaseFocus(root: Element, previous?: HTMLElement | null): void {
  const at = document.activeElement
  if (!root.contains(at)) return
  const wanted = previous ? outwards(previous).filter((el) => !root.contains(el)) : []
  // `root` is still shown: what has the focus in it would count as a place that is fine.
  if (at instanceof HTMLElement) at.blur()
  handBack(placeOf(wanted), true)
  if (focusIsLost()) focusMain()
}
