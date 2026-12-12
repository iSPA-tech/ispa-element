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
