/** Keep an image index inside the list, wrapping at both ends. An empty list gives 0. */
export function wrapIndex(index: number, total: number): number {
  if (total <= 0) return 0
  return ((index % total) + total) % total
}

/** The zoom a press on the image gives: 1 goes to 2, anything else goes back to 1. */
export function nextZoom(scale: number): number {
  return scale === 1 ? 2 : 1
}

/**
 * Which way a swipe went: `1` for next (the finger moved left), `-1` for previous, `0` for none. The movement must be
 * mostly horizontal and longer than `threshold` pixels (48 by default).
 */
export function swipeDirection(dx: number, dy: number, threshold = 48): -1 | 0 | 1 {
  if (Math.abs(dx) < threshold || Math.abs(dx) <= Math.abs(dy)) return 0
  return dx < 0 ? 1 : -1
}
