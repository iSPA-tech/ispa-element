/** Swipe right to dismiss a message, touch only. The drag is written straight to the element; nothing here is reactive. */
const SWIPE_DISMISS = 80

export function useSwipeDismiss(dismiss: (id: string) => void) {
  const drags = new WeakMap<EventTarget, { start: number; dx: number }>()
  function onPointerDown(event: PointerEvent) {
    if (event.pointerType !== 'touch' || !event.currentTarget) return
    drags.set(event.currentTarget, { start: event.clientX, dx: 0 })
  }
  function onPointerMove(event: PointerEvent) {
    const drag = event.currentTarget && drags.get(event.currentTarget)
    if (!drag) return
    drag.dx = Math.max(0, event.clientX - drag.start)
    ;(event.currentTarget as HTMLElement).style.setProperty('--dx', `${drag.dx}px`)
  }
  function onPointerEnd(event: PointerEvent, id: string) {
    const el = event.currentTarget as HTMLElement | null
    const drag = el && drags.get(el)
    if (!el || !drag) return
    drags.delete(el)
    if (event.type === 'pointerup' && drag.dx > SWIPE_DISMISS) dismiss(id)
    else el.style.setProperty('--dx', '0px')
  }
  return { onPointerDown, onPointerMove, onPointerEnd }
}
