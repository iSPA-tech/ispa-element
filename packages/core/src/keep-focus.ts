// The open modal dialogs and what can take the focus after each one: what had it before the dialog opened, then the trigger of the panel
// that was in, and so on outwards.
const openers = new Map<HTMLElement, HTMLElement[]>()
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

/** `opener`, the trigger of the panel it is in, the trigger of the panel that one is in, and so on. */
function outwards(opener: Element | null): HTMLElement[] {
  // The element with the focus was removed a moment ago, together with its panel.
  let at = opener && opener !== document.body ? opener : last instanceof HTMLElement && !last.isConnected ? last : null
  const found: HTMLElement[] = []
  while (at instanceof HTMLElement && !found.includes(at)) {
    found.push(at)
    let panel: Element | null = at
    while (panel && !triggers.has(panel)) panel = panel.parentElement
    at = panel && triggers.get(panel)!
  }
  return found
}

/** The focus is nowhere a person can see: on the body, or still on a control of a dialog that has closed. */
function focusIsLost(): boolean {
  const at = document.activeElement
  return !at || at === document.body || at.closest('dialog:not([open])') !== null
}

/**
 * Remember what has the focus as a modal dialog opens (or `opener`, when the dialog is open already). The returned function hands it
 * back, once, and is called after the dialog has closed.
 *
 * Dialogs stack, and they may close in any order, also in one update: while another dialog is on top, the page and the dialogs under it
 * cannot take the focus. So a dialog that was opened from inside this one gets this one's opener, and hands the focus back there when it closes.
 *
 * An opener in a floating panel that has closed meanwhile (`ownPanel`) gives way to the trigger of that panel.
 *
 * `onlyIfLost` leaves the focus alone where the browser or the page has put it already. Framework-free.
 */
export function keepFocus(dialog: HTMLElement, opener: Element | null = document.activeElement): (onlyIfLost?: boolean) => void {
  openers.set(dialog, outwards(opener))
  let given = false
  return (onlyIfLost = false) => {
    if (given) return
    given = true
    const back = openers.get(dialog) ?? []
    openers.delete(dialog)
    for (const [other, from] of openers) if (from.some((el) => dialog.contains(el))) openers.set(other, back)
    if (onlyIfLost && !focusIsLost()) return
    for (const el of back) {
      if (!el.isConnected) continue
      el.focus()
      // The browser refuses an element that is not shown.
      if (document.activeElement === el || !focusIsLost()) return
    }
  }
}
