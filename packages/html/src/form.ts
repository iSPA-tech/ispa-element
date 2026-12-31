import { requestReveal } from '@ispa-tech/element-core'
import { fill, idOf, IspaElement } from './base.ts'

type Control = HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement
const isControl = (target: EventTarget | null): target is Control =>
  target instanceof HTMLInputElement || target instanceof HTMLSelectElement || target instanceof HTMLTextAreaElement
const CHECKS = ['valueMissing', 'typeMismatch', 'patternMismatch', 'tooShort', 'tooLong', 'rangeUnderflow', 'rangeOverflow', 'stepMismatch', 'badInput'] as const
const dashed = (name: string) => name.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`)

/**
 * `<ispa-form>` around a `<form>`: the browser checks the fields (`required`, `type`, `pattern`, `min` and so on), and the message stands under
 * the field, in the `ispa-form-item__help` of its `ispa-form-item`, instead of in the browser's bubble. The browser gives the message in
 * its language. A field can bring its own: `data-value-missing="Please enter your name"` (the name of the check in `ValidityState`), or
 * `data-message` for all of them. A hint that stands there comes back when the field is right.
 */
export class IspaForm extends IspaElement {
  protected start(): () => void {
    const hints = new Map<Element, () => void>()
    const helpOf = (control: Control) => control.closest('.ispa-form-item')?.querySelector<HTMLElement>('.ispa-form-item__help') ?? null
    const restore = (help: Element) => {
      hints.get(help)?.()
      hints.delete(help)
    }
    const show = (control: Control) => {
      const help = helpOf(control)
      // A picker says itself why it did not take a text.
      if (!help || (control.validity.customError && control.closest('ispa-picker'))) return
      const wrong = !control.validity.valid
      // Radios and boxes that share a name are one field.
      const group = 'name' in control && control.name && (control.type === 'radio' || control.type === 'checkbox') ? control.form?.elements.namedItem(control.name) : null
      for (const one of group instanceof RadioNodeList ? Array.from(group).filter(isControl) : [control]) {
        if (wrong) one.setAttribute('aria-invalid', 'true')
        else one.removeAttribute('aria-invalid')
        const names = new Set((one.getAttribute('aria-describedby') ?? '').split(' ')).add(idOf(help))
        one.setAttribute('aria-describedby', [...names].filter(Boolean).join(' '))
      }
      help.classList.toggle('ispa-form-item__help--error', wrong)
      help.classList.toggle('ispa-form-item__help--default', !wrong)
      if (wrong) {
        const failed = CHECKS.find((check) => control.validity[check])
        // What the page set with `setCustomValidity` is more exact than `data-message`.
        const message = (failed && control.getAttribute(`data-${dashed(failed)}`)) || (!control.validity.customError && control.getAttribute('data-message')) || control.validationMessage
        // The hint of the page is put aside as it is, and not written again.
        if (hints.has(help)) help.textContent = message
        else hints.set(help, fill(help, new Text(message)))
      } else restore(help)
    }

    let first = true
    const onInvalid = (event: Event) => {
      const control = event.target
      // Without a place for the message the browser says it, as always.
      if (!isControl(control) || !helpOf(control)) return
      event.preventDefault()
      show(control)
      if (!first) return
      // The check runs over all fields at once: the first one gets the focus, and is brought into view.
      first = false
      setTimeout(() => (first = true))
      requestReveal(control)
      control.focus()
    }
    // A field that was wrong is checked again while the person corrects it; one that was not is left alone until the form is sent.
    const onEdit = (event: Event) => isControl(event.target) && event.target.getAttribute('aria-invalid') === 'true' && show(event.target)
    const onReset = () => {
      for (const help of [...hints.keys()]) {
        restore(help)
        help.classList.replace('ispa-form-item__help--error', 'ispa-form-item__help--default')
      }
      for (const control of this.querySelectorAll('[aria-invalid="true"]')) control.removeAttribute('aria-invalid')
    }
    this.addEventListener('invalid', onInvalid, true)
    this.addEventListener('input', onEdit)
    this.addEventListener('change', onEdit)
    this.addEventListener('reset', onReset)
    return () => {
      onReset()
      this.removeEventListener('invalid', onInvalid, true)
      this.removeEventListener('input', onEdit)
      this.removeEventListener('change', onEdit)
      this.removeEventListener('reset', onReset)
    }
  }
}
