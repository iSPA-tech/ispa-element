/** Bubbling event a field raises so the closed panel or inactive tab around it opens or is chosen. */
export const REVEAL_EVENT = 'ispa:reveal'

/** Ask the containers around `el` to show it: dispatches a bubbling `ispa:reveal` event from `el`. */
export function requestReveal(el: Element): void {
  el.dispatchEvent(new CustomEvent(REVEAL_EVENT, { bubbles: true }))
}

/**
 * What takes the focus for a field: `root` itself when it can, else the first text field, list, box or `tabindex` widget inside
 * it, else the first button (a switch, the button of an upload). Hidden inputs, disabled controls and controls out of the tab
 * order are passed over.
 */
export function focusTarget(root: Element | null | undefined): HTMLElement | null {
  if (!root) return null
  const usable = ':not([hidden], [disabled], [tabindex="-1"])'
  const field = `input:not([type="hidden"])${usable}, textarea${usable}, select${usable}, [tabindex]${usable}:not(button)`
  const button = `button${usable}`
  if (root.matches(`${field}, ${button}`)) return root as HTMLElement
  return root.querySelector<HTMLElement>(field) ?? root.querySelector<HTMLElement>(button)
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
