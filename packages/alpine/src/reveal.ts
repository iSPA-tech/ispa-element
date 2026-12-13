import { observeReveal } from '@ispa-tech/element-core'
import type { DirectiveCallback } from 'alpinejs'

/**
 * `x-ispa-reveal`: entrance for a section of a page.
 *
 * The element is in its final state in the markup, so it is readable before Alpine starts and without JavaScript.
 * When Alpine starts, an element that is not on screen yet gets `data-reveal="pending"`; when it scrolls into view
 * that attribute is removed and `data-revealed` is set. An element already on screen, and every element under
 * reduced motion, gets `data-revealed` at once and is never hidden. Style the waiting state with
 * `not-print:data-[reveal=pending]:` utilities (a printed page must not keep a section hidden) and put the
 * transition on the element.
 * The expression is optional: the share of the element that must be visible, 0..1 (`x-ispa-reveal="0.25"`).
 */
export const reveal: DirectiveCallback = (el, { expression }, { evaluate, cleanup }) => {
  const threshold = expression ? Number(evaluate(expression)) || 0 : 0
  let shown = false
  const stop = observeReveal(el, {
    threshold,
    onReveal: () => {
      shown = true
      el.removeAttribute('data-reveal')
      el.setAttribute('data-revealed', '')
    },
  })
  if (!shown) el.setAttribute('data-reveal', 'pending')
  cleanup(stop)
}
