/** The CSS variable that holds how far a stack of floating buttons on `side` reaches above the bottom corner. */
export const floatOffsetName = (side: 'start' | 'end') => `--ispa-float-offset-${side}`

type Owner = { el: HTMLElement; size: () => string | null }
const owners = new Map<string, Owner[]>()

// One variable on the root element, set by the owner that arrived last and takes space now.
function publish(name: string, el: HTMLElement, size: () => string | null): () => void {
  const style = document.documentElement.style
  const list = owners.get(name) ?? []
  const owner = { el, size }
  list.push(owner)
  owners.set(name, list)
  const apply = () => {
    let value: string | null = null
    for (let i = list.length - 1; i >= 0 && value === null; i--) value = list[i]!.size()
    if (value === null) style.removeProperty(name)
    else style.setProperty(name, value)
  }
  const resize = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(apply)
  resize?.observe(el)
  // Showing, hiding and sliding away do not all change the size.
  const mutation = typeof MutationObserver === 'undefined' ? null : new MutationObserver(apply)
  mutation?.observe(el, { attributes: true, attributeFilter: ['hidden', 'data-state'] })
  apply()
  return () => {
    resize?.disconnect()
    mutation?.disconnect()
    list.splice(list.indexOf(owner), 1)
    apply()
    if (!list.length) owners.delete(name)
  }
}

/**
 * Keep `--ispa-float-offset-<side>` on the page's root element equal to the height of `el` (a fixed stack in the bottom
 * corner) plus 12px and the safe area, so another fixed element on the same side, such as `back-to-top`, can sit above
 * it with plain CSS. The value follows the stack when it changes size. With two stacks on one side the one that arrived
 * last decides; the variable is removed when the last one leaves. Returns the cleanup.
 */
export function watchFloatOffset(el: HTMLElement, side: 'start' | 'end'): () => void {
  return publish(floatOffsetName(side), el, () => `calc(env(safe-area-inset-bottom) + ${el.offsetHeight + 12}px)`)
}

/**
 * Keep the root variable `name` equal to the height of `el` plus `gap` while `el` takes space at an edge of the window,
 * and remove it while `el` is hidden or slid away (`data-state="hidden"`), so the other fixed or sticky elements of that
 * edge can stack after it: `--ispa-banner-top`, `--ispa-banner-bottom`, `--ispa-header-offset`,
 * `--ispa-action-bar-offset` and `--ispa-network-offset`. Returns the cleanup.
 */
export function watchEdgeOffset(el: HTMLElement, name: string, gap = 0): () => void {
  return publish(name, el, () => (el.offsetHeight && el.dataset.state !== 'hidden' ? `${el.offsetHeight + gap}px` : null))
}
