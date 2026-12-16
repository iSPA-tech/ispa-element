/** Bubbling event a field raises so the closed panel or inactive tab around it opens or is chosen. */
export const REVEAL_EVENT = 'ispa:reveal'

/** Ask the containers around `el` to show it: dispatches a bubbling `ispa:reveal` event from `el`. */
export function requestReveal(el: Element): void {
  el.dispatchEvent(new CustomEvent(REVEAL_EVENT, { bubbles: true }))
}

/**
 * Position, among the children of `root` that match `selector`, of the one that holds `target`; -1 when none does.
 * Only direct children count, so a panel of a collapse or tabs nested inside a panel is never mistaken for an own panel.
 */
export function panelIndexOf(root: Element, target: EventTarget | null, selector: string): number {
  if (!(target instanceof Node)) return -1
  const panels = Array.from(root.children).filter((child) => child.matches(selector))
  return panels.findIndex((panel) => panel.contains(target))
}
