/**
 * A dialog opened with `showModal()` is above every z-index and makes the rest of the page inert, so a fixed host of
 * messages (toast, notification) must live inside the dialog on top while one is open. Framework-free.
 */

// Where the browser does not know `:modal`, every open dialog counts.
export const knowsModal = () => typeof CSS !== 'undefined' && typeof CSS.supports === 'function' && CSS.supports('selector(:modal)')

/**
 * Call `fn` at once and after every change with the modal dialog on top (the one opened last), or null when none is open.
 * The same dialog may be given again. Returns the function that stops watching.
 */
export function followTopDialog(fn: (dialog: HTMLDialogElement | null) => void): () => void {
  const selector = knowsModal() ? 'dialog:modal' : 'dialog[open]'
  let open: HTMLDialogElement[] = []
  const check = () => {
    const now = Array.from(document.querySelectorAll<HTMLDialogElement>(selector))
    open = [...open.filter((dialog) => now.includes(dialog)), ...now.filter((dialog) => !open.includes(dialog))]
    fn(open[open.length - 1] ?? null)
  }
  const observer = new MutationObserver(check)
  observer.observe(document.documentElement, { subtree: true, attributes: true, attributeFilter: ['open'] })
  check()
  return () => observer.disconnect()
}

/**
 * After a host was moved: inside a dialog it is shown as a manual popover, so the dialog's own box (its transform, blur or
 * overflow) neither moves nor cuts it; back in the page it is a plain fixed element again. The host needs the utilities
 * that undo the browser's popover look (margin, border, background, size, overflow).
 */
export function raiseHost(host: HTMLElement, inDialog: boolean): void {
  if (typeof host.showPopover !== 'function') return
  if (!inDialog) {
    host.removeAttribute('popover')
    return
  }
  host.setAttribute('popover', 'manual')
  if (!host.matches(':popover-open')) host.showPopover()
}
