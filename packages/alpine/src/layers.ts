import { isImeKey } from '@ispa-tech/element-core'

/**
 * The layers on screen (a dialog, a drawer, a dropdown, a popover), in the order they opened. Escape closes only the
 * topmost one, so a dropdown inside a modal closes first and the modal stays.
 */
const stack: HTMLElement[] = []

/** Put `el` on top of the layers. Returns the function that takes it off again; call it when the layer closes. */
export function openLayer(el: HTMLElement): () => void {
  stack.push(el)
  return () => {
    const index = stack.lastIndexOf(el)
    if (index !== -1) stack.splice(index, 1)
  }
}

/** Whether `el` is the layer on top. */
export const isTopmost = (el: HTMLElement): boolean => stack[stack.length - 1] === el

/**
 * Call `close` when Escape is pressed while `el` is the topmost layer. The key is then handled: layers below do not
 * see it. Returns the function that stops listening.
 */
export function onEscape(el: HTMLElement, close: () => void): () => void {
  const handler = (event: KeyboardEvent) => {
    if (event.key !== 'Escape' || event.defaultPrevented || isImeKey(event) || !isTopmost(el)) return
    event.preventDefault()
    close()
  }
  document.addEventListener('keydown', handler)
  return () => document.removeEventListener('keydown', handler)
}
