/**
 * Focus an element that may not be shown yet: a panel is invisible until the floating helper has placed it, and an
 * invisible element cannot take the focus. Tries again on the next frames, up to `tries`.
 */
export function focusSoon(find: () => HTMLElement | null | undefined, tries = 20): void {
  const el = find()
  el?.focus()
  if (el && document.activeElement !== el && tries > 0) requestAnimationFrame(() => focusSoon(find, tries - 1))
}
