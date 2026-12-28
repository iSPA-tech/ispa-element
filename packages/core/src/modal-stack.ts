import { knowsModal } from './top-dialog.ts'

/**
 * The modal dialogs of this library that are open, and the `inert` attribute on each one that lies under another.
 *
 * A browser makes everything outside the dialog on top inert by itself. WebKit does not renew that for a dialog that was on top before: Tab walks
 * into it, Enter presses its OK, and it takes the focus when a dialog between the two closes. The attribute says the same in a way that every
 * browser follows. A dialog inside the markup of an inert one is not touched by it while it is the one on top (HTML: it escapes the inertness around it).
 */
type Layer = {
  /** The attribute was set here, and not by the page. */
  ours: boolean
  /** The browser has said that the dialog is about to close. */
  closing: boolean
}
const layers = new Map<Element, Layer>()
// When each dialog opened, as a number that grows: a dialog that the browser closed and the page showed again is on top.
const opened = new WeakMap<Element, number>()
let count = 0
let observer: MutationObserver | null = null

const isShown = (dialog: Element) => dialog.isConnected && dialog.hasAttribute('open') && (!knowsModal() || dialog.matches(':modal'))

/** The registered dialogs that are open, the one on top last. */
const shown = () =>
  [...layers]
    .filter(([dialog, layer]) => !layer.closing && isShown(dialog))
    .map(([dialog]) => dialog)
    .sort((a, b) => opened.get(a)! - opened.get(b)!)

function refresh(): void {
  const open = shown()
  const top = open.at(-1)
  for (const [dialog, layer] of layers) {
    const under = dialog !== top && open.includes(dialog)
    // An attribute that the page has set is the page's: it is neither set again nor taken away.
    if (under && !dialog.hasAttribute('inert')) {
      dialog.setAttribute('inert', '')
      layer.ours = true
    } else if (!under && layer.ours) {
      dialog.removeAttribute('inert')
      layer.ours = false
    }
  }
}

/** The attribute `open` tells of every way to open and close. A dialog that a script takes off the page is only looked for while two are open. */
const watch = () => observer?.observe(document, { subtree: true, attributes: true, attributeFilter: ['open'], childList: layers.size > 1 })

if (typeof document !== 'undefined' && typeof MutationObserver !== 'undefined') {
  // It starts with the module: an observer that is made first is told first, so the order is known before a component asks for it.
  observer = new MutationObserver((records) => {
    for (const { type, target } of records) {
      if (type !== 'attributes' || !(target instanceof HTMLDialogElement)) continue
      if (target.open) opened.set(target, ++count)
      const layer = layers.get(target)
      if (layer) layer.closing = false
    }
    if (layers.size) refresh()
  })
  watch()
  // Before the browser closes the dialog and gives the focus back, and before the page goes on in the same task: the one under it can take the focus by then.
  document.addEventListener(
    'beforetoggle',
    (event) => {
      const layer = layers.get(event.target as Element)
      if (!layer || (event as ToggleEvent).newState !== 'closed') return
      layer.closing = true
      refresh()
    },
    true,
  )
}

/**
 * Register a modal dialog, just before or after it opens. The returned function takes it off again after it has closed, and gives the dialog of this
 * library that is still open over it, or null.
 */
export function enterStack(dialog: Element): () => Element | null {
  const layer: Layer = { ours: layers.get(dialog)?.ours ?? false, closing: false }
  layers.set(dialog, layer)
  if (!isShown(dialog) || !opened.has(dialog)) opened.set(dialog, ++count)
  watch()
  refresh()
  return () => {
    const at = opened.get(dialog)!
    // Registered again meanwhile: the later one takes it off.
    if (layers.get(dialog) === layer) {
      if (layer.ours) dialog.removeAttribute('inert')
      layers.delete(dialog)
      watch()
      refresh()
    }
    const top = shown().at(-1)
    return top && opened.get(top)! > at ? top : null
  }
}
