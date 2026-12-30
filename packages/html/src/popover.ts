import { anchorTo, isUnderDialog, ownPanel, type Placement, isImeKey } from '@ispa-tech/element-core'
import { Base } from './base.ts'

const DELAY = 100

/**
 * `<ispa-popover>` around a trigger and its `[popover]` panel: the panel opens beside the trigger. The browser opens and closes it
 * (`popovertarget` on the button, Escape, a press outside). `trigger="hover"` and `trigger="focus"` open it that way instead; Escape
 * still closes it.
 * `placement` is `top`, `bottom-start` and so on; the default is `bottom-start`.
 */
export class IspaPopover extends Base {
  #unplace: (() => void) | null = null
  #timer: ReturnType<typeof setTimeout> | undefined
  #listening = false

  get panel(): HTMLElement | null {
    return this.querySelector<HTMLElement>(':scope > [popover]')
  }

  connectedCallback(): void {
    if (this.#listening) return
    this.#listening = true
    // These two events do not bubble, but they pass here on their way down.
    this.addEventListener('beforetoggle', this.#onToggle as EventListener, true)
    this.addEventListener('toggle', this.#onToggle as EventListener, true)
    this.addEventListener('pointerenter', (event) => event.pointerType !== 'touch' && this.#on('hover') && this.#later(true))
    this.addEventListener('pointerleave', (event) => event.pointerType !== 'touch' && this.#on('hover') && this.#later(false))
    this.addEventListener('focusin', () => this.#on('focus') && this.#show(true))
    this.addEventListener('focusout', (event) => this.#on('focus') && !this.contains(event.relatedTarget as Node | null) && this.#show(false))
  }

  disconnectedCallback(): void {
    clearTimeout(this.#timer)
    this.#leave()
  }

  #on(name: string): boolean {
    return (this.getAttribute('trigger') ?? '').split(/\s+/).includes(name)
  }

  #show(open: boolean): void {
    clearTimeout(this.#timer)
    const panel = this.panel
    if (!panel || panel.matches(':popover-open') === open) return
    // The browser closes an `auto` panel on any press outside, and that press may be the one that gave the trigger its focus.
    if (open) panel.popover = 'manual'
    panel.togglePopover(open)
  }

  #later(open: boolean): void {
    clearTimeout(this.#timer)
    this.#timer = setTimeout(() => this.#show(open), DELAY)
  }

  // Placed from the moment it is about to open: the observer of its size runs before the first frame that shows it.
  #onToggle = (event: ToggleEvent): void => {
    const panel = this.panel
    if (event.target !== panel || !panel) return
    if (event.newState === 'closed') return this.#leave()
    const trigger = this.firstElementChild
    if (this.#unplace || !trigger || trigger === panel) return
    ownPanel(panel, trigger)
    const unplace = anchorTo(trigger, panel, { placement: (this.getAttribute('placement') ?? 'bottom-start') as Placement, offset: 8 })
    if (panel.popover === 'manual') document.addEventListener('keydown', this.#onKey)
    this.#unplace = () => {
      document.removeEventListener('keydown', this.#onKey)
      unplace()
    }
  }

  #onKey = (event: KeyboardEvent): void => {
    // A dialog over the panel is the layer on top: the key is for it.
    if (event.key !== 'Escape' || event.defaultPrevented || isImeKey(event) || isUnderDialog(this.panel!, event)) return
    // Used up here, so a dialog around the trigger stays open: the next Escape is for the dialog.
    event.preventDefault()
    this.#show(false)
  }

  #leave(): void {
    this.#unplace?.()
    this.#unplace = null
  }
}
