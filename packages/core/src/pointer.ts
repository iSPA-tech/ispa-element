const FINE_POINTER = '(hover: hover) and (pointer: fine)'

/**
 * Keep `--x` and `--y` (pixels from the element's top-left corner) on `el` while a mouse or trackpad moves over it, for
 * a look that follows the pointer. Does nothing on a device without a fine hovering pointer (a touch screen), and
 * ignores a touch or pen contact. Writes at most once for each animation frame. Returns the cleanup, which also removes
 * the two variables.
 */
export function trackPointer(el: HTMLElement): () => void {
  if (typeof window.matchMedia !== 'function' || !window.matchMedia(FINE_POINTER).matches) return () => {}
  let x = 0
  let y = 0
  let frame = 0
  let pending = false
  const write = () => {
    pending = false
    const box = el.getBoundingClientRect()
    el.style.setProperty('--x', `${Math.round(x - box.left)}px`)
    el.style.setProperty('--y', `${Math.round(y - box.top)}px`)
  }
  const onMove = (event: PointerEvent) => {
    if (event.pointerType === 'touch' || event.pointerType === 'pen') return
    x = event.clientX
    y = event.clientY
    if (pending) return
    pending = true
    frame = requestAnimationFrame(write)
  }
  el.addEventListener('pointermove', onMove, { passive: true })
  return () => {
    el.removeEventListener('pointermove', onMove)
    if (pending) cancelAnimationFrame(frame)
    pending = false
    el.style.removeProperty('--x')
    el.style.removeProperty('--y')
  }
}

/**
 * @internal Not part of the public API: it is here for the adapters, and may change or go without a release note.
 * Whether what enters or leaves an element can rest on it: a mouse or a pen. After a tap a browser sends the enter of a mouse that never leaves, so
 * listen to `pointerenter` and `pointerleave`, which say that it was a finger.
 */
export const hovers = (event: { pointerType: string }): boolean => event.pointerType !== 'touch'
