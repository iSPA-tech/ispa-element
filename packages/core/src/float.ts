/** The CSS variable that holds how far a stack of floating buttons on `side` reaches above the bottom corner. */
export const floatOffsetName = (side: 'start' | 'end') => `--ispa-float-offset-${side}`

const owners = new Map<string, HTMLElement[]>()

/**
 * Keep `--ispa-float-offset-<side>` on the page's root element equal to the height of `el` (a fixed stack in the bottom
 * corner) plus 12px and the safe area, so another fixed element on the same side, such as `back-to-top`, can sit above
 * it with plain CSS. The value follows the stack when it changes size. With two stacks on one side the one that arrived
 * last decides; the variable is removed when the last one leaves. Returns the cleanup.
 */
export function watchFloatOffset(el: HTMLElement, side: 'start' | 'end'): () => void {
  const name = floatOffsetName(side)
  const style = document.documentElement.style
  const list = owners.get(name) ?? []
  list.push(el)
  owners.set(name, list)
  const apply = () => {
    if (list[list.length - 1] === el) style.setProperty(name, `calc(env(safe-area-inset-bottom) + ${el.offsetHeight + 12}px)`)
  }
  const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(apply)
  observer?.observe(el)
  apply()
  return () => {
    observer?.disconnect()
    list.splice(list.indexOf(el), 1)
    const last = list[list.length - 1]
    if (last) style.setProperty(name, `calc(env(safe-area-inset-bottom) + ${last.offsetHeight + 12}px)`)
    else {
      style.removeProperty(name)
      owners.delete(name)
    }
  }
}
