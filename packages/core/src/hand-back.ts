import { refocus } from './invoker.ts'
import { knowsModal } from './top-dialog.ts'

/** What can take the focus back, the best first, and what stands around it, from the inside out. */
export type Place = { wanted: HTMLElement[]; around: HTMLElement[] }

/** The place of `wanted`, as it is now: an element that leaves the page later cannot tell any more where it was. */
export function placeOf(wanted: HTMLElement[]): Place {
  const around: HTMLElement[] = []
  // A dialog closes, and what is around it says nothing about where its opener is: the last resort.
  const outside: HTMLElement[] = []
  for (const el of wanted) {
    let list = around
    for (let at: HTMLElement | null = el; at && at !== document.body; at = at.parentElement) {
      list.push(at)
      if (at.matches('dialog')) list = outside
    }
  }
  return { wanted, around: [...around, ...outside] }
}

/** `el` is in something inert. A modal dialog that is open escapes what is around it, so only the attribute on the dialog itself, or inside it, counts there. */
const isInert = (el: Element) => {
  const inert = el.closest('[inert]')
  const dialog = el.closest(knowsModal() ? 'dialog:modal' : 'dialog[open]')
  return inert !== null && !(dialog && dialog !== inert && inert.contains(dialog))
}

/** The browser refuses the focus here, or takes it away in the next frame: gone, disabled, inert, in a closed dialog or not shown. */
const refuses = (el: Element) => !el.isConnected || el.matches(':disabled') || isInert(el) || el.closest('dialog:not([open])') !== null || el.checkVisibility?.() === false

/** The focus is nowhere a person can see. */
export function focusIsLost(): boolean {
  const at = document.activeElement
  return !at || at === document.body || refuses(at)
}

/**
 * Give the focus to the first of `wanted` that takes it. When none does, because the page has started to load that area, the focus waits on the
 * nearest element around it and goes on to the control as soon as that takes it, unless the person has moved on. A control that is gone for good
 * leaves the focus where it waits, so Tab goes on from there. `still` does not scroll to the control. Framework-free.
 */
export function handBack({ wanted, around }: Place, still = false): void {
  let waitingOn: HTMLElement | null = null
  let leave = () => {}

  const wait = (el: HTMLElement) => {
    leave()
    const added = !el.hasAttribute('tabindex')
    // Such an area needs no ring around all of it; the next Tab shows one on a control.
    const outline = el.style.outline
    if (added) {
      el.tabIndex = -1
      el.style.outline = 'none'
    }
    waitingOn = el
    // The window that loses the focus sends `blur` too, and the element is still the active one then.
    const onBlur = () => document.activeElement !== el && (leave(), observer.disconnect())
    leave = () => {
      leave = () => {}
      waitingOn = null
      el.removeEventListener('blur', onBlur)
      if (added) {
        el.removeAttribute('tabindex')
        el.style.outline = outline
      }
    }
    el.addEventListener('blur', onBlur)
    el.focus({ preventScroll: true })
  }
  const takes = (el: HTMLElement) => {
    if (refuses(el)) return false
    refocus(el, still || waitingOn !== null)
    const at = document.activeElement
    // Also when it stays in a dialog that is still open on top: that one hands it back later.
    return at === el || (at !== waitingOn && !focusIsLost())
  }
  const settle = () => {
    // The second is a dialog that is still open on top.
    if (wanted.some(takes) || (!focusIsLost() && document.activeElement !== waitingOn)) return
    const el = around.find((el) => !refuses(el))
    if (el && el !== waitingOn) wait(el)
  }

  const observer = new MutationObserver(() => {
    if (focusIsLost() || document.activeElement === waitingOn) settle()
  })
  // What makes a control refuse the focus is an attribute of it or of something around it, or one of them being taken out.
  for (const el of around) observer.observe(el, { attributes: true, childList: true })
  settle()
  // An update that closes the dialog can disable the control a moment later. After this frame that is no longer the business of the dialog.
  requestAnimationFrame(() => {
    if (focusIsLost()) settle()
    if (!waitingOn) observer.disconnect()
  })
}
