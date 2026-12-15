export type IndicatorMeasure = { x: number; width: number }

/**
 * Where a sliding indicator must sit to cover `option`: its offset from the inside of the track's left border,
 * and its width. Position the indicator at the track's left padding edge and move it by `x`.
 */
export function measureIndicator(track: HTMLElement, option: HTMLElement): IndicatorMeasure {
  const t = track.getBoundingClientRect()
  const o = option.getBoundingClientRect()
  return { x: o.left - t.left - track.clientLeft, width: o.width }
}

/**
 * Keep an indicator on the active option while the track changes size (labels, fonts, container width).
 * `apply` runs once at the start and after every resize, with null when nothing is active.
 * Returns a function that stops observing; call it on unmount.
 * Hold the elements and the returned function in plain variables, not in reactive state: a proxied DOM node or
 * observer breaks native method calls.
 */
export function observeIndicator(
  track: HTMLElement,
  getActive: () => HTMLElement | null,
  apply: (measure: IndicatorMeasure | null) => void,
): () => void {
  const place = () => {
    const active = getActive()
    apply(active ? measureIndicator(track, active) : null)
  }
  place()
  if (typeof ResizeObserver !== 'function') return () => {}
  const observer = new ResizeObserver(place)
  observer.observe(track)
  return () => observer.disconnect()
}

/** Where an indicator sits along one axis: its offset from the track's start and its size, in px. */
export type IndicatorBox = { offset: number; size: number }

/**
 * Move an indicator to a new place and size with transforms only (FLIP), so no `width` or `height` is animated.
 * The indicator takes its new size at once, scaled back to the old size around its start edge (give it
 * `origin-left` or `origin-top` and a `scale-x-(--sx)` or `scale-y-(--sy)` class), and its transition then plays
 * `translate` and `scale` to rest. At rest the scale is 1, so it renders exactly as an indicator sized by width or
 * height. Its transition is on under `data-ready` (`data-ready:transition-[translate,scale]`); before that attribute
 * is set (the first placement) it moves at once. The start state is written with an inline `transition: none`:
 * dropping the class alone would leave `transition-property: all` with the duration class still on.
 * `from` is the previous box, or null on the first placement.
 */
export function moveIndicator(
  el: HTMLElement,
  from: IndicatorBox | null,
  to: IndicatorBox,
  vars: { offset: string; size: string; scale: string },
): void {
  const set = (offset: number, scale: number) => {
    el.style.setProperty(vars.offset, `${offset}px`)
    el.style.setProperty(vars.scale, String(scale))
  }
  el.style.setProperty(vars.size, `${to.size}px`)
  if (!from || !el.hasAttribute('data-ready') || from.size === to.size || to.size <= 0 || from.size <= 0) {
    set(to.offset, 1)
    return
  }
  el.style.transition = 'none'
  set(from.offset, from.size / to.size)
  // Reading the layout commits the start state before the transition comes back.
  void el.offsetWidth
  el.style.transition = ''
  set(to.offset, 1)
}
