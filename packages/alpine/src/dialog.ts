import { invoker, keepFocus } from '@ispa-tech/element-core'
import { isTopmost, onEscape, openLayer } from './layers.ts'
import { bringHostsHome } from './message-host.ts'
import type { Magics } from './types.ts'

export type DialogOptions = {
  /** The request Escape, the dark area and the close button raise: `cancel` for a modal, `close` for a drawer. */
  event?: 'cancel' | 'close'
  /** False: Escape does not ask to close. The browser's own close is still prevented. */
  keyboard?: boolean
  /** False: a click on the dark area does not ask to close. */
  maskClosable?: boolean
  /** The id of the control that gets the focus on close when no press opened the dialog, as after a reload with it open. */
  opener?: string
}

export type DialogOkDetail = {
  /** The click on OK. */
  event: Event | null
  /** Keep OK busy, and the dialog open, until the promise settles. The dialog closes, or the form of OK is sent, only when it fulfils. */
  wait: (work: PromiseLike<unknown>) => void
}

// The page behind a dialog must not scroll. Every open dialog asks for the lock but the page is locked once: the
// first lock saves the page's own values, the last release puts them back.
let locks = 0
let saved: Array<[name: string, value: string, priority: string]> = []

/** Lock the scroll of the page; the returned function releases this lock, once. */
export function lockBodyScroll(): () => void {
  const body = document.body
  if (locks++ === 0) {
    saved = ['overflow', 'padding-right'].map((name) => [name, body.style.getPropertyValue(name), body.style.getPropertyPriority(name)])
    // The scrollbar leaves with the overflow: its width stays as padding so the page does not jump.
    const bar = document.documentElement.clientWidth > 0 ? window.innerWidth - document.documentElement.clientWidth : 0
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

type State = Magics & { isOpen: boolean; waiting: boolean; show: (loaded?: boolean) => void; hide: () => void; request: (name: string, source: Event | null) => void }

/** The server sent the form back in an open dialog: begin at the first field that it refused. An `autofocus` of the page wins. */
function toRefused(dialog: HTMLElement) {
  if (dialog.querySelector('[autofocus]')) return
  for (const field of dialog.querySelectorAll<HTMLElement>('[aria-invalid="true"]')) {
    // A refused group (radio, rate) takes no focus itself: the chosen control in it does, or else the first that can.
    for (const target of [field, field.querySelector<HTMLElement>(':checked'), ...field.querySelectorAll<HTMLElement>('input, button, select, textarea, [tabindex]')]) {
      target?.focus()
      if (target && document.activeElement === target) return
    }
  }
}

/**
 * `x-data="ispaDialog({ event, keyboard, maskClosable })"` on the `<dialog>` of a modal or a drawer. It opens the
 * dialog with `showModal()` (the page behind is inert), locks the page scroll once, puts the dialog on the layer
 * stack so Escape closes only the topmost layer, and hands the focus back to what had it, or to `opener` when nothing did.
 *
 * It opens when the page dispatches `ispa-dialog-open` with `{ id }` (the id of the dialog) and closes on
 * `ispa-dialog-close`; a dialog rendered with the `open` attribute is upgraded to a modal one when Alpine starts.
 * OK, Cancel, the close button, Escape and the dark area raise `ispa-ok`, `ispa-cancel` or `ispa-close` on the dialog
 * (they bubble and can be cancelled: `.prevent` keeps the dialog open); unless stopped the dialog closes, then
 * `ispa-after-close` is raised. A submit button used as OK is left to its form: the dialog does not close for it.
 *
 * A listener of `ispa-ok` can call `event.detail.wait(promise)`: until the promise settles OK is busy and Cancel, the
 * close button, Escape and the dark area do nothing (`ispa-dialog-close` still closes). When it fulfils the dialog closes,
 * or the form of a submit OK is sent; when it rejects the dialog stays open and OK can be pressed again.
 */
export function ispaDialog(options: DialogOptions = {}) {
  const request = options.event ?? 'cancel'
  const keyboard = options.keyboard !== false
  const maskClosable = options.maskClosable !== false
  const named = () => (options.opener ? document.getElementById(options.opener) : null)
  let dialog: HTMLDialogElement | null = null
  let giveBack: ReturnType<typeof keepFocus> | null = null
  let unlock: (() => void) | null = null
  let leaveLayer: (() => void) | null = null
  let stopEscape: (() => void) | null = null
  let onNativeClose: (() => void) | null = null
  let pressed: EventTarget | null = null
  // The browser is about to close the dialog and the page has already been asked.
  let asked = false
  // How often the dialog has closed: an answer that comes late is not for a dialog that was opened again.
  let closes = 0
  // Ends the wait of the OK that is busy now. A dialog that closes ends it, so one that is opened again is not held by an old answer.
  let endWait: (() => void) | null = null

  // The OK of this dialog, not one of a popconfirm or a dialog in the body.
  const okButton = () =>
    Array.from(dialog?.querySelectorAll<HTMLElement>('[data-part="footer"] > [data-part="ok"]') ?? []).find((el) => el.closest('dialog') === dialog)

  // The dark area is the dialog and the elements marked `data-mask`.
  const isMask = (target: EventTarget | null) => target === dialog || (target instanceof HTMLElement && target.hasAttribute('data-mask'))

  function release() {
    stopEscape?.()
    leaveLayer?.()
    unlock?.()
    stopEscape = leaveLayer = unlock = null
  }

  return {
    isOpen: false,
    /** A promise given to `wait` is pending. */
    waiting: false,

    init(this: State) {
      dialog = this.$el as HTMLDialogElement
      // The browser lets a page prevent `cancel` once per user action and then closes the dialog all the same; a form
      // with method="dialog" closes it with no `cancel` at all. Ask the page, and show the dialog again if it stays open.
      onNativeClose = () => {
        const again = asked
        asked = false
        if (!dialog || !this.isOpen || dialog.hasAttribute('open')) return
        if (!again) this.request(request, null)
        if (!this.isOpen) return
        dialog.showModal()
        // It is on top now, also when it lay under another one: Escape is for this one.
        leaveLayer?.()
        leaveLayer = openLayer(dialog)
      }
      dialog.addEventListener('close', onNativeClose)
      // Rendered open (the page's no-JS state): the dialog is a plain element; make it a modal one.
      if (dialog.hasAttribute('open')) {
        dialog.removeAttribute('open')
        this.show(true)
      }
    },

    destroy() {
      closes++
      if (dialog && onNativeClose) dialog.removeEventListener('close', onNativeClose)
      if (dialog) bringHostsHome(dialog)
      if (dialog?.hasAttribute('open')) dialog.close()
      release()
      // A page that has moved the focus itself keeps it.
      giveBack?.(true)
      dialog = giveBack = null
    },

    /** `loaded`: the page came with the dialog open, so what has the focus (an autofocus, say) did not open it. */
    show(this: State, loaded = false) {
      if (!dialog || this.isOpen) return
      giveBack = keepFocus(dialog, loaded ? (named() ?? invoker(dialog)) : (invoker(dialog) ?? named()))
      dialog.showModal()
      if (loaded) toRefused(dialog)
      leaveLayer = openLayer(dialog)
      // Escape arrives as a keydown first: the layer on top handles it, so a dropdown in a modal closes first.
      // With `keyboard: false` the key is still used up: left alone, the second press closes the dialog in the browser.
      stopEscape = onEscape(dialog, () => {
        if (keyboard) this.request(request, null)
      })
      unlock = lockBodyScroll()
      this.isOpen = true
    },

    hide(this: State) {
      if (!dialog || !this.isOpen) return
      this.isOpen = false
      closes++
      endWait?.()
      release()
      if (dialog.hasAttribute('open')) dialog.close()
      giveBack?.()
      giveBack = null
      dialog.dispatchEvent(new CustomEvent('ispa-after-close', { bubbles: true }))
    },

    /** Raise `ispa-<name>`; unless the page cancelled it, close. Nothing happens while OK is busy, also when the server rendered it so. */
    request(this: State, name: string, source: Event | null) {
      if (!dialog || !this.isOpen || this.waiting || okButton()?.getAttribute('aria-busy') === 'true') return
      const raised = new CustomEvent(`ispa-${name}`, { bubbles: true, cancelable: true, detail: { event: source } })
      if (dialog.dispatchEvent(raised)) this.hide()
    },

    cancel(this: State, source: Event | null) {
      this.request('cancel', source)
    },
    close(this: State, source: Event | null) {
      this.request('close', source)
    },
    ok(this: State, source: Event | null) {
      if (!dialog || !this.isOpen || this.waiting) return
      const pending: Array<PromiseLike<unknown>> = []
      const detail: DialogOkDetail = { event: source, wait: (work) => void pending.push(work) }
      const raised = new CustomEvent('ispa-ok', { bubbles: true, cancelable: true, detail })
      const pressed = source?.currentTarget as HTMLButtonElement | null | undefined
      const submit = pressed?.type === 'submit'
      const agreed = dialog.dispatchEvent(raised)
      if (!pending.length) {
        if (agreed && !submit) this.hide()
        return
      }
      // The form waits for the answer too.
      if (submit) source!.preventDefault()
      const button = pressed instanceof HTMLButtonElement ? pressed : okButton()
      const before = closes
      const busy = (on: boolean) => {
        this.waiting = on
        for (const name of ['aria-busy', 'aria-disabled']) {
          if (on) button?.setAttribute(name, 'true')
          else button?.removeAttribute(name)
        }
      }
      busy(true)
      endWait = () => {
        endWait = null
        busy(false)
      }
      void Promise.allSettled(pending).then((results) => {
        // Closed meanwhile: the wait has ended already, and a later one is not this one's to end.
        if (closes !== before) return
        endWait?.()
        // The page reports its own error.
        if (!agreed || results.some((result) => result.status === 'rejected')) return
        if (submit) pressed!.form?.requestSubmit(pressed)
        else this.hide()
      })
    },

    /** `ispa-dialog-open` and `ispa-dialog-close` on the window: they name the dialog by id. */
    onRequest(this: State, event: Event, open: boolean) {
      if (!dialog || (event as CustomEvent<{ id?: string }>).detail?.id !== dialog.id) return
      if (open) this.show()
      else this.hide()
    },

    // The browser's own Escape (`cancel`) would close the dialog behind the page's back: it is always prevented and
    // handed to the layer stack, so only the topmost dialog asks to close.
    onCancel(this: State, event: Event) {
      event.preventDefault()
      asked = !event.cancelable
      if (keyboard && dialog && isTopmost(dialog)) this.request(request, event)
    },

    // A press that starts inside the panel and ends on the dark area (a drag over text) reports its click there:
    // it must not close.
    onMousedown(event: MouseEvent) {
      pressed = event.target
    },
    onClick(this: State, event: MouseEvent) {
      const start = pressed
      pressed = null
      if (!isMask(event.target) || (start !== null && !isMask(start))) return
      if (maskClosable) this.request(request, event)
    },
  }
}
