// Behaviour that only needs a click: one listener on the document knows the class of the button, so the markup needs no tag around it
// and content that arrives later works without a call.

import { announce, setText } from './base.ts'

const closest = (event: Event, selector: string) => (event.target instanceof Element ? event.target.closest<HTMLElement>(selector) : null)

/** A button that is busy or `aria-disabled`, also one of a pagination, keeps the focus, and does nothing. In the capture phase, before any listener of the page. */
export function blockInactive(event: MouseEvent): void {
  if (!closest(event, '.ispa-button:is([aria-disabled="true"], [aria-busy="true"]), .ispa-pagination [aria-disabled="true"]')) return
  event.preventDefault()
  event.stopImmediatePropagation()
}

const DISMISS = '.ispa-alert__dismiss, .ispa-tag__close, .ispa-badge__remove'

/** The close button of an alert, a tag or a badge takes it away, unless the page prevents the `ispa:dismiss` event. */
export function onDismiss(event: MouseEvent): void {
  const button = event.defaultPrevented ? null : closest(event, DISMISS)
  const item = button?.closest<HTMLElement>('.ispa-alert, .ispa-tag, .ispa-badge')
  if (!button || !item || !item.dispatchEvent(new CustomEvent('ispa:dismiss', { bubbles: true, cancelable: true }))) return
  // The button goes away with the item, so the focus moves to the close button of the one beside it.
  if (document.activeElement === button) {
    const beside = (el: Element | null) => (el?.matches('.ispa-alert, .ispa-tag, .ispa-badge') ? el.querySelector<HTMLElement>(DISMISS) : null)
    ;(beside(item.nextElementSibling) ?? beside(item.previousElementSibling))?.focus()
  }
  item.remove()
}

const inputOf = (button: Element) => button.closest('.ispa-input')?.querySelector<HTMLInputElement>('.ispa-input__input')

/** The buttons in a field do not take the focus from it. */
export function keepFocus(event: MouseEvent): void {
  if (closest(event, '.ispa-input__clear, .ispa-input__visibility, .ispa-input-number__control')) event.preventDefault()
}

/** Clear a field, or show and hide a password. */
export function onFieldButton(event: MouseEvent): void {
  const button = closest(event, '.ispa-input__clear, .ispa-input__visibility')
  const input = button && inputOf(button)
  if (!button || !input) return
  if (button.matches('.ispa-input__clear')) {
    input.value = ''
    announce(input)
    input.focus()
    return
  }
  const show = input.type === 'password'
  const [start, end] = [input.selectionStart, input.selectionEnd]
  input.type = show ? 'text' : 'password'
  button.setAttribute('aria-pressed', String(show))
  // Pressed with the keyboard, the button keeps the focus. Changing the type drops the caret in some browsers: it is put back.
  if (document.activeElement === button) return
  input.focus()
  if (start !== null) input.setSelectionRange(start, end)
}

/** The number of characters as a reader counts them, and the limit when the field has one. */
export function countCharacters(event: Event): void {
  const input = event.target
  if (!(input instanceof HTMLInputElement || input instanceof HTMLTextAreaElement)) return
  const count = input.closest('.ispa-input, .ispa-textarea')?.querySelector('.ispa-input__count, .ispa-textarea__count')
  if (!count) return
  const length = [...new Intl.Segmenter().segment(input.value)].length
  setText(count, input.maxLength < 0 ? String(length) : `${length} / ${input.maxLength}`)
}

/** A text area that grows with its text, where the browser cannot do that by itself (Firefox, and Safari before 26.2). */
export function growTextarea(event: Event): void {
  const area = event.target
  if (!(area instanceof HTMLTextAreaElement) || !area.matches('.ispa-textarea__input--grow')) return
  area.style.height = 'auto'
  area.style.height = `${area.scrollHeight}px`
}

const STEP = '.ispa-input-number__increase, .ispa-input-number__decrease, .ispa-input-number__control'

/** The buttons of a number field, on its native `<input type="number">`: the step and the limits are the input's own. */
export function onStep(event: MouseEvent): void {
  const button = closest(event, STEP)
  const input = button?.closest('.ispa-input-number')?.querySelector<HTMLInputElement>('.ispa-input-number__input')
  if (!button || !input || input.disabled || input.readOnly) return
  const before = input.value
  if (button.matches('.ispa-input-number__decrease, .ispa-input-number__control-down')) input.stepDown()
  else input.stepUp()
  if (input.value !== before) announce(input)
}

/** A button that stays pressed. The page can refuse in `ispa:toggle`, whose `detail` is the state to come. */
export function onToggle(event: MouseEvent): void {
  const button = event.defaultPrevented ? null : closest(event, '.ispa-toggle-button[aria-pressed]')
  if (!button || button.ariaBusy === 'true') return
  const next = button.getAttribute('aria-pressed') !== 'true'
  if (!button.dispatchEvent(new CustomEvent('ispa:toggle', { bubbles: true, cancelable: true, detail: next }))) return
  button.setAttribute('aria-pressed', String(next))
  // The burst belongs to a press by the visitor, so it is not played when the page sets the state.
  button.dataset.burst = String(next)
  if (next) setTimeout(() => (button.dataset.burst = 'false'), 400)
}

/** A picture of an avatar that does not load gives way to the letters or the icon after it. */
export function onAvatarError(event: Event): void {
  if (event.target instanceof HTMLImageElement && event.target.matches('.ispa-avatar__image')) event.target.hidden = true
}
