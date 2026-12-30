import { isImeKey } from './input-method.ts'
import { keepFocus } from './keep-focus.ts'
import { knowsModal } from './top-dialog.ts'

type Saved = Array<[name: string, value: string, priority: string]>

// The page behind a dialog must not scroll. Every open modal and drawer asks for the lock, but the page is locked
// once: the first lock saves the page's own values, the last release puts them back.
let locks = 0
let saved: Saved = []

/** Lock the scroll of the page; the returned function releases this lock, once. */
export function lockBodyScroll(): () => void {
  const body = document.body
  if (locks++ === 0) {
    saved = ['overflow', 'padding-right'].map((name) => [name, body.style.getPropertyValue(name), body.style.getPropertyPriority(name)])
    // The scrollbar leaves with the overflow: its width is kept as padding so the page does not jump.
    const bar = window.innerWidth - document.documentElement.clientWidth
    if (bar > 0) body.style.setProperty('padding-right', `${(parseFloat(getComputedStyle(body).paddingRight) || 0) + bar}px`, 'important')
    body.style.setProperty('overflow', 'hidden', 'important')
  }
  let released = false
  return () => {
    if (released) return
    released = true
    if (--locks > 0) return
    for (const [name, value, priority] of saved) {
      if (value) body.style.setProperty(name, value, priority)
      else body.style.removeProperty(name)
    }
    saved = []
  }
}

const hyphenate = (key: string) => key.replace(/\B([A-Z])/g, '-$1').toLowerCase()
// A number, or a string of digits (width="480" is 480px), is pixels; any other string is a CSS length.
const px = (value: number | string) => (typeof value === 'number' || /^\d+(\.\d+)?$/.test(value.trim()) ? `${String(value).trim()}px` : value)

/** A size prop as a CSS length: a number is pixels, a string is used as it is. */
export const cssLength = px

/**
 * Set the properties of a style object on an element, with `important`: the admin builds Tailwind in important mode,
 * so a plain inline style would lose to a utility. Returns the names it set, to remove them when the object changes.
 */
export function applyImportant(el: HTMLElement, style: Record<string, string | number> | undefined, before: string[] = []): string[] {
  for (const name of before) el.style.removeProperty(name)
  const names: string[] = []
  for (const [key, value] of Object.entries(style ?? {})) {
    const name = key.startsWith('--') ? key : hyphenate(key)
    el.style.setProperty(name, String(value), 'important')
    names.push(name)
  }
  return names
}

// The open modal dialogs, in the order they opened: Escape belongs to the last one.
const escapeStack: HTMLDialogElement[] = []

/**
 * Take the Escape key for an open modal dialog. The browser lets a page prevent the dialog's `cancel` event only once
 * per user action and then closes the dialog by itself, so the key is prevented here, before the browser acts on it.
 * It listens on `window`: a panel inside the dialog that uses the key has prevented it by then, and closes alone.
 * Returns the function that stops listening.
 */
export function onDialogEscape(dialog: HTMLDialogElement, close: () => void): () => void {
  escapeStack.push(dialog)
  const onKey = (event: KeyboardEvent) => {
    if (event.key !== 'Escape' || event.defaultPrevented || isImeKey(event) || escapeStack[escapeStack.length - 1] !== dialog) return
    // The focus is in a dialog that is not ours (opened over this one): the key is for that one.
    const inside = event.target instanceof Element ? event.target.closest('dialog') : null
    if (inside && inside !== dialog) return
    event.preventDefault()
    close()
  }
  window.addEventListener('keydown', onKey)
  return () => {
    window.removeEventListener('keydown', onKey)
    const at = escapeStack.lastIndexOf(dialog)
    if (at !== -1) escapeStack.splice(at, 1)
  }
}

/**
 * Whether a modal dialog lies over `layer` (a popover, a dropdown, the panel of a picker) as `event`, an Escape, arrives. The key is then
 * for the dialog: the layer neither closes nor uses it up. A layer inside the dialog on top is over it, and closes first. The dialog the
 * key was pressed in counts; pressed on the body, the last one that took Escape does. Framework-free.
 */
export function isUnderDialog(layer: Element, event: Event): boolean {
  const at = event.target instanceof Element ? event.target.closest(knowsModal() ? 'dialog:modal' : 'dialog[open]') : null
  const over = at ?? escapeStack[escapeStack.length - 1]
  return !!over && !over.contains(layer)
}

export type ModalDialogOptions = {
  open: () => boolean
  keyboard: () => boolean
  maskClosable: () => boolean
  /** The person asked to close: Escape, a click on the dark area. The page decides whether to close. */
  requestClose: () => void
  /** The dialog has opened (`true`) or closed (`false`); runs after the browser state and the focus are settled. */
  changed: (open: boolean) => void
  /** Run `fn` once the page has had the time to render its answer to `requestClose`. */
  settled: (fn: () => void) => void
}

/**
 * What a modal and a drawer share, around a native `<dialog>`: open it with `showModal()` and close it with `close()`
 * as `open` changes, lock the page once, hand the focus back, and turn Escape (the key, or the dialog's `cancel` event
 * from a back gesture) and a click on the dark area into one request to close. Nothing here closes the dialog by
 * itself: the page owns `open`. When the browser closes it all the same, the page is asked, and the dialog is shown
 * again if the page keeps it open. The component calls `sync` after each render in which `open` may have changed. Framework-free.
 */
export function modalDialog(options: ModalDialogOptions) {
  let dialog: HTMLDialogElement | null = null
  let giveBack: ReturnType<typeof keepFocus> | null = null
  let unlock: (() => void) | null = null
  let stopEscape: (() => void) | null = null
  let pressed: EventTarget | null = null
  // What this code did last, which the browser may have undone.
  let shown = false
  // The browser is about to close the dialog and the page has already been asked.
  let asked = false

  function release() {
    stopEscape?.()
    unlock?.()
    stopEscape = unlock = null
  }

  function sync() {
    if (!dialog) return
    if (options.open()) {
      if (dialog.hasAttribute('open')) return
      if (shown) {
        dialog.showModal()
        return
      }
      shown = true
      giveBack = keepFocus(dialog)
      dialog.showModal()
      unlock = lockBodyScroll()
      stopEscape = onDialogEscape(dialog, ask)
      options.changed(true)
    } else if (shown) {
      shown = false
      if (dialog.hasAttribute('open')) dialog.close()
      release()
      giveBack?.()
      giveBack = null
      options.changed(false)
    }
  }

  // The element appears after the first open (it is rendered lazily): its ref runs `sync` for that first open.
  const setDialog = (el: HTMLDialogElement | null) => {
    if (el !== dialog) {
      dialog?.removeEventListener('close', onNativeClose)
      el?.addEventListener('close', onNativeClose)
    }
    dialog = el
    if (dialog) sync()
  }
  /** The component goes away. */
  function destroy() {
    shown = false
    if (dialog?.hasAttribute('open')) dialog.close()
    release()
    dialog?.removeEventListener('close', onNativeClose)
    dialog = null
    // Also when the page takes an open dialog away; a page that has moved the focus itself keeps it.
    giveBack?.(true)
    giveBack = null
  }

  function ask() {
    if (options.keyboard()) options.requestClose()
  }
  // The browser would close the dialog itself, behind the page's back: it is always prevented, and when the browser
  // does not allow that (`cancelable` is false) `onNativeClose` follows.
  const onCancel = (event: Event) => {
    event.preventDefault()
    asked = !event.cancelable
    ask()
  }
  // The dialog has closed. Not by us: ask the page (a form with method="dialog" gives no `cancel` first), then follow it.
  function onNativeClose() {
    const again = asked
    asked = false
    if (!shown || dialog?.hasAttribute('open')) return
    if (!again) options.requestClose()
    options.settled(sync)
  }

  // The dark area is the dialog and the elements marked `data-mask`. A press that starts inside the panel and ends
  // on the dark area (a drag over text) reports its click there: it must not close.
  const isMask = (target: EventTarget | null) => target === dialog || (target instanceof HTMLElement && target.hasAttribute('data-mask'))
  const onMousedown = (event: MouseEvent) => {
    pressed = event.target
  }
  const onClick = (event: MouseEvent) => {
    const start = pressed
    pressed = null
    // No press recorded: a click made by code. Otherwise the press and the click are both on the dark area.
    if (!isMask(event.target) || (start !== null && !isMask(start))) return
    if (options.maskClosable()) options.requestClose()
  }

  return { setDialog, sync, destroy, onCancel, onMousedown, onClick }
}
