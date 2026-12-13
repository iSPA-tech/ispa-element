import { onBeforeUnmount, watch } from 'vue'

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
// A number, or a string of digits (ant-design reads width="480" as 480px), is pixels; any other string is a CSS length.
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

export type ModalDialogOptions = {
  open: () => boolean
  keyboard: () => boolean
  maskClosable: () => boolean
  /** The person asked to close: Escape, a click on the dark area. The page decides whether to close. */
  requestClose: () => void
  /** The dialog has opened (`true`) or closed (`false`); runs after the browser state and the focus are settled. */
  changed: (open: boolean) => void
}

/**
 * What a modal and a drawer share, around a native `<dialog>`: open it with `showModal()` and close it with `close()`
 * as `open` changes, lock the page once, hand the focus back, and turn Escape (the dialog's `cancel` event) and a click
 * on the dark area into one request to close. Nothing here closes the dialog by itself: the page owns `open`.
 */
export function useModalDialog(options: ModalDialogOptions) {
  let dialog: HTMLDialogElement | null = null
  let returnTo: HTMLElement | null = null
  let unlock: (() => void) | null = null
  let pressed: EventTarget | null = null

  function sync() {
    if (!dialog) return
    if (options.open()) {
      if (dialog.hasAttribute('open')) return
      returnTo = document.activeElement instanceof HTMLElement ? document.activeElement : null
      dialog.showModal()
      unlock = lockBodyScroll()
      options.changed(true)
    } else if (dialog.hasAttribute('open')) {
      dialog.close()
      unlock?.()
      unlock = null
      const back = returnTo
      returnTo = null
      if (back?.isConnected) back.focus()
      options.changed(false)
    }
  }

  // The element appears after the first open (it is rendered lazily): its ref runs `sync` for that first open.
  const setDialog = (el: unknown) => {
    dialog = el as HTMLDialogElement | null
    if (dialog) sync()
  }
  watch(options.open, sync, { flush: 'post' })
  onBeforeUnmount(() => {
    if (dialog?.hasAttribute('open')) dialog.close()
    unlock?.()
    unlock = null
    dialog = null
    returnTo = null
  })

  // Escape. The browser would close the dialog itself, behind the page's back: it is always prevented.
  const onCancel = (event: Event) => {
    event.preventDefault()
    if (options.keyboard()) options.requestClose()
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

  return { setDialog, onCancel, onMousedown, onClick }
}
