const isBusy = (el: Element) => el.getAttribute('aria-busy') === 'true'
const isSubmit = (el: Element) => (el instanceof HTMLButtonElement || el instanceof HTMLInputElement) && el.type === 'submit'

const guards = new WeakMap<Node, { users: number; stop: () => void }>()

/**
 * Keep a form from being sent while one of its submit buttons is loading (`aria-busy="true"`): through another submit button, the
 * Enter key in a field, or `requestSubmit()`. `form.submit()` raises no event and is not stopped.
 *
 * One set of listeners serves the document or shadow root that `node` is in, however often this is called; it goes away when every
 * caller has called the function it got back. The buttons are read when the form is sent, so nothing has to be undone afterwards.
 */
export function guardBusySubmit(node: Node): () => void {
  const found = node.getRootNode()
  // An element that is not on the page yet has another element as its root.
  const root = found instanceof Element ? found.ownerDocument : found
  let guard = guards.get(root)
  if (!guard) guards.set(root, (guard = { users: 0, stop: listen(root as Document | ShadowRoot) }))
  guard.users++
  let released = false
  return () => {
    if (released) return
    released = true
    if (--guard.users > 0) return
    guard.stop()
    guards.delete(root)
  }
}

function listen(root: Document | ShadowRoot): () => void {
  // The buttons that were not busy when a click began: the page's handler of that very click may turn loading on before the form
  // is sent, and that first send has to pass.
  let idleAtClick: Set<Element> | null = null
  const onClick = () => {
    idleAtClick = new Set(Array.from(root.querySelectorAll('button, input')).filter((el) => !isBusy(el)))
    setTimeout(() => (idleAtClick = null))
  }
  const onSubmit = (event: Event) => {
    if (!(event.target instanceof HTMLFormElement)) return
    // `elements` also has a button outside the form that names it with `form`.
    if (!Array.from(event.target.elements).some((el) => isSubmit(el) && isBusy(el) && !idleAtClick?.has(el))) return
    event.preventDefault()
    event.stopImmediatePropagation()
  }
  root.addEventListener('click', onClick, true)
  root.addEventListener('submit', onSubmit, true)
  return () => {
    root.removeEventListener('click', onClick, true)
    root.removeEventListener('submit', onSubmit, true)
  }
}
