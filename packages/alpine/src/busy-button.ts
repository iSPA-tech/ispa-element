import { guardBusySubmit } from '@ispa-tech/element-core'

let installed = false

/**
 * A loading `<x-ispa::button>` keeps the focus, so it has `aria-disabled` and `aria-busy` but no `disabled`. This stops what a press
 * would do: a click, a link, and a form submit (the Enter key in a field also clicks the submit button). One listener for the page, in the
 * capture phase, so it runs before every listener on the button. The form of a loading submit button is not sent another way either.
 */
export function guardBusyButtons(): void {
  if (installed || typeof document === 'undefined') return
  installed = true
  guardBusySubmit(document)
  document.addEventListener(
    'click',
    (event) => {
      if (!(event.target as Element | null)?.closest?.('button[aria-disabled="true"][aria-busy="true"], a[aria-disabled="true"][aria-busy="true"]')) return
      event.preventDefault()
      event.stopImmediatePropagation()
    },
    true,
  )
}
