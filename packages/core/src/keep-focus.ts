// The open modal dialogs and what had the focus before each one opened.
const openers = new Map<HTMLElement, HTMLElement | null>()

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
 * `onlyIfLost` leaves the focus alone where the browser or the page has put it already. Framework-free.
 */
export function keepFocus(dialog: HTMLElement, opener: Element | null = document.activeElement): (onlyIfLost?: boolean) => void {
  openers.set(dialog, opener instanceof HTMLElement ? opener : null)
  let given = false
  return (onlyIfLost = false) => {
    if (given) return
    given = true
    const back = openers.get(dialog) ?? null
    openers.delete(dialog)
    for (const [other, from] of openers) if (from && dialog.contains(from)) openers.set(other, back)
    if (back?.isConnected && (!onlyIfLost || focusIsLost())) back.focus()
  }
}
