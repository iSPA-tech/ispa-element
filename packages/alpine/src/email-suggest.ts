import { afterPress, suggestEmailDomain } from '@ispa-tech/element-core'
import type { Magics } from './types.ts'

export type EmailSuggestOptions = {
  /** The domains to compare with, instead of the built-in list. */
  domains?: string[] | null
}

/**
 * `x-data="ispaEmailSuggest({ domains })"` on the `[data-part="suggestion"]` live region that `<x-ispa::input type="email" suggest>`
 * renders inside its root. On blur it offers the nearest known mail domain when the typed one looks like a typo: the
 * sentence is the region's `data-template` (`{email}` marks the button), the button puts the address in the field.
 * Typing clears the line. It never sets an error and never touches what was typed.
 */
export function ispaEmailSuggest(options: EmailSuggestOptions = {}) {
  let stop: (() => void) | null = null
  return {
    init(this: Magics) {
      const region = this.$el
      const input = region.closest('.i-input')?.querySelector<HTMLInputElement>('input')
      const message = region.querySelector<HTMLElement>('[data-part="suggestion-text"]')
      const before = message?.querySelector<HTMLElement>('[data-part="before"]')
      const apply = message?.querySelector<HTMLButtonElement>('[data-part="apply"]')
      const after = message?.querySelector<HTMLElement>('[data-part="after"]')
      if (!input || !message || !before || !apply || !after) return

      const template = region.dataset.template || 'Did you mean {email}?'
      const at = template.indexOf('{email}')
      const [head, tail] = at < 0 ? [template, ''] : [template.slice(0, at), template.slice(at + 7)]
      let current = ''
      const show = (email: string) => {
        current = email
        before.textContent = email ? head : ''
        apply.textContent = email
        after.textContent = email ? tail : ''
        message.hidden = !email
      }
      // After the press that left the field: the line moves what stands under it, and a button there would miss its click.
      let callOff = () => {}
      const onBlur = () => {
        callOff()
        callOff = afterPress(() => show(suggestEmailDomain(input.value, options.domains ?? undefined) ?? ''))
      }
      const onInput = () => {
        callOff()
        show('')
      }
      const onApply = () => {
        if (!current) return
        input.value = current
        // The field's own input event carries the change, so listeners see what a keystroke would give them.
        input.dispatchEvent(new Event('input', { bubbles: true }))
        show('')
        input.focus()
      }
      input.addEventListener('blur', onBlur)
      input.addEventListener('input', onInput)
      apply.addEventListener('click', onApply)
      stop = () => {
        callOff()
        input.removeEventListener('blur', onBlur)
        input.removeEventListener('input', onInput)
        apply.removeEventListener('click', onApply)
      }
    },
    destroy() {
      stop?.()
      stop = null
    },
  }
}
