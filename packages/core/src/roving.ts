/**
 * Roving focus for a one-dimensional set (radio group, tabs, toolbar): the index that the pressed key moves to,
 * or null when the key is not a navigation key. ArrowRight and ArrowDown go forward, ArrowLeft and ArrowUp go
 * back, Home and End jump to the ends. With `wraps` the ends are joined; without it movement stops there.
 * The caller decides what to do with disabled items (usually: ask again from the returned index).
 */
export function rovingKeys(e: KeyboardEvent, index: number, count: number, wraps = true): number | null {
  if (count <= 0) return null
  const last = count - 1
  switch (e.key) {
    case 'ArrowRight':
    case 'ArrowDown':
      return index >= last ? (wraps ? 0 : last) : index + 1
    case 'ArrowLeft':
    case 'ArrowUp':
      return index <= 0 ? (wraps ? last : 0) : index - 1
    case 'Home':
      return 0
    case 'End':
      return last
    default:
      return null
  }
}
