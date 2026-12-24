// Behaviour that only needs a click: one listener on the document knows the class of the button, so the markup needs no tag around it
// and content that arrives later works without a call.

const closest = (event: Event, selector: string) => (event.target instanceof Element ? event.target.closest<HTMLElement>(selector) : null)

/** A button that is busy or `aria-disabled` keeps the focus, and does nothing. In the capture phase, before any listener of the page. */
export function blockInactive(event: MouseEvent): void {
  if (!closest(event, '.ispa-button:is([aria-disabled="true"], [aria-busy="true"])')) return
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

/** The buttons in a text field do not take the focus from it. */
export function keepFocus(event: MouseEvent): void {
  if (closest(event, '.ispa-input__clear, .ispa-input__visibility')) event.preventDefault()
}

/** Clear a field, or show and hide a password. */
export function onFieldButton(event: MouseEvent): void {
  const button = closest(event, '.ispa-input__clear, .ispa-input__visibility')
  const input = button && inputOf(button)
  if (!button || !input) return
  if (button.matches('.ispa-input__clear')) {
    input.value = ''
    // What a person who empties the field by hand would send.
    input.dispatchEvent(new Event('input', { bubbles: true }))
    input.dispatchEvent(new Event('change', { bubbles: true }))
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
  if (!(input instanceof HTMLInputElement) || !input.matches('.ispa-input__input')) return
  const count = input.closest('.ispa-input')?.querySelector('.ispa-input__count')
  if (!count) return
  const length = [...new Intl.Segmenter().segment(input.value)].length
  count.textContent = input.maxLength < 0 ? String(length) : `${length} / ${input.maxLength}`
}
