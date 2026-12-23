import { followTopDialog, raiseHost } from '@ispa-tech/element-core'

const hosts = new Map<HTMLElement, (dialog: HTMLElement | null) => void>()

/**
 * Keep a fixed host of messages (toast, notification) usable while a modal dialog is open: the dialog on top covers the
 * page and makes it inert, so the host moves into that dialog and back to its place afterwards. `moved` runs after each
 * move: a move drops the focus without a `focusout`. Returns the function that stops it.
 */
export function followDialogs(host: HTMLElement, moved: () => void): () => void {
  const home = document.createComment('ispa-message-host')
  host.before(home)
  const move = (dialog: HTMLElement | null) => {
    if (dialog ? host.parentNode === dialog : host.previousSibling === home) return
    if (dialog) dialog.append(host)
    else if (home.isConnected) home.after(host)
    else document.body.append(host)
    raiseHost(host, dialog !== null)
    moved()
  }
  hosts.set(host, move)
  const stop = followTopDialog(move)
  return () => {
    stop()
    hosts.delete(host)
    home.remove()
  }
}

/** Take the hosts out of a dialog that is about to leave the page, or they would be removed with it. */
export function bringHostsHome(dialog: HTMLElement): void {
  for (const [host, move] of hosts) if (dialog.contains(host)) move(null)
}
