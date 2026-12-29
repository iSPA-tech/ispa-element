import { invoker, keepFocus, lockBodyScroll, onDialogEscape } from '@ispa-tech/element-core'
import { Base } from './base.ts'

/** Ask an open dialog to close: the page can refuse in the `cancel` event, as it can for the Escape key. */
export function requestClose(dialog: HTMLDialogElement): void {
  if (typeof dialog.requestClose === 'function') dialog.requestClose()
  else if (dialog.dispatchEvent(new Event('cancel', { cancelable: true }))) dialog.close()
}

// The dark area is the dialog itself and the boxes that place the panel.
const MASK = 'dialog, .ispa-drawer__wrap, .ispa-modal__wrap, .ispa-modal__layout'

/**
 * `<ispa-dialog>` around a `<dialog>`: a press on the dark area closes it, and the page behind does not scroll. The browser does the
 * rest: opening from a button, the Escape key, the focus. The focus is handed back here only where the browser loses it: when the
 * dialog closes under or together with another one, leaves the page while it is open, or was opened by a press that gave the button no focus. `closedby` on the dialog says what may close
 * it, as in HTML: `any` (also when it is left out), `closerequest` (Escape, not the dark area) or `none`.
 *
 * Nothing is looked up when the tag connects: a script in the head runs before the parser has reached the content.
 */
export class IspaDialog extends Base {
  #stop: (() => void) | null = null
  #release: (() => void) | null = null
  #opener: Element | null = null

  /** The dialog this tag is for. */
  get dialog(): HTMLDialogElement | null {
    return this.querySelector<HTMLDialogElement>(':scope > dialog')
  }

  connectedCallback(): void {
    let pressed: EventTarget | null = null
    const isMask = (target: EventTarget | null) => target instanceof Element && target.matches(MASK) && target.closest('dialog') === this.dialog
    const onMousedown = (event: MouseEvent) => {
      pressed = event.target
    }
    // A press that starts in the panel and ends on the dark area (a drag over text) reports its click there: it must not close.
    const onClick = (event: MouseEvent) => {
      const start = pressed
      pressed = null
      if (!isMask(event.target) || (start !== null && !isMask(start))) return
      const dialog = this.dialog!
      if ((dialog.getAttribute('closedby') ?? 'any') === 'any') requestClose(dialog)
    }
    // Sent before the browser moves the focus into the dialog. Without it the button that was pressed is known all the same.
    const onBeforeToggle = (event: Event) => {
      if (event.target === this.dialog && (event as ToggleEvent).newState === 'open') this.#opener = invoker()
    }
    this.addEventListener('mousedown', onMousedown)
    this.addEventListener('click', onClick)
    this.addEventListener('beforetoggle', onBeforeToggle, true)
    // The attribute tells of every way to open and close, in every browser.
    const observer = new MutationObserver(() => this.#follow())
    observer.observe(this, { subtree: true, attributes: true, attributeFilter: ['open'] })
    this.#stop = () => {
      this.removeEventListener('mousedown', onMousedown)
      this.removeEventListener('click', onClick)
      this.removeEventListener('beforetoggle', onBeforeToggle, true)
      observer.disconnect()
      this.#leave()
    }
    this.#follow()
  }

  disconnectedCallback(): void {
    this.#stop?.()
    this.#stop = null
  }

  #follow(): void {
    const dialog = this.dialog
    if (!dialog?.open) return this.#leave()
    if (this.#release) return
    const unlock = lockBodyScroll()
    // Not every browser knows `closedby`, so the key is taken here.
    const free = dialog.getAttribute('closedby') === 'none' ? onDialogEscape(dialog, () => {}) : null
    const giveBack = keepFocus(dialog, this.#opener ?? undefined)
    this.#opener = null
    this.#release = () => {
      unlock()
      free?.()
      giveBack(true)
    }
  }

  #leave(): void {
    this.#release?.()
    this.#release = null
  }
}
