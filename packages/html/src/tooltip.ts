import { anchorTo, type Placement, isImeKey } from '@ispa-tech/element-core'
import { Base } from './base.ts'

/** How long the pointer may be off the trigger and the hint, on its way from one to the other. */
const LEAVE_DELAY = 100
const FOCUSABLE = 'a[href], button, input, select, textarea, summary, [tabindex]:not([tabindex="-1"])'
let count = 0

/**
 * `<ispa-tooltip text="…">` around its trigger: a short hint on hover and on keyboard focus. For a hint with markup, leave `text` out and
 * put `<div class="ispa-tooltip" role="tooltip" popover="manual">` after the trigger. `placement` is `top` by default, `delay` is the
 * time the pointer rests on the trigger first, in milliseconds (100).
 */
export class IspaTooltip extends Base {
  #observer: MutationObserver | null = null
  #enter: ReturnType<typeof setTimeout> | undefined
  #exit: ReturnType<typeof setTimeout> | undefined
  #close: (() => void) | null = null
  #stand: (() => void) | null = null
  #listening = false

  connectedCallback(): void {
    // A disabled control gets no focus and no pointer events, so this tag stands in for it. The control may change later.
    this.#observer = new MutationObserver(() => this.#check())
    this.#observer.observe(this, { subtree: true, childList: true, attributes: true, attributeFilter: ['disabled'] })
    this.#check()
    if (this.#listening) return
    this.#listening = true
    this.addEventListener('mouseenter', () => {
      this.#clear()
      this.#enter = setTimeout(() => this.show(), Number(this.getAttribute('delay') ?? 100))
    })
    this.addEventListener('mouseleave', () => this.#leave())
    this.addEventListener('focusin', () => this.show())
    this.addEventListener('focusout', () => this.#leave())
  }

  disconnectedCallback(): void {
    this.#observer?.disconnect()
    this.hide()
  }

  show(): void {
    this.#clear()
    if (this.#close || !this.isConnected) return
    const own = this.querySelector<HTMLElement>(':scope > .ispa-tooltip')
    const text = this.getAttribute('text')
    const beside = this.#stand ? this : this.#trigger()
    if (!beside || (!own && !text)) return
    const panel = own ?? document.createElement('div')
    if (!own) {
      panel.className = 'ispa-tooltip'
      panel.setAttribute('role', 'tooltip')
      panel.popover = 'manual'
      panel.textContent = text
      this.append(panel)
    }
    panel.id ||= `ispa-tooltip-${++count}`
    panel.showPopover()
    // The place of a tag without a box is that of the trigger in it.
    const unplace = anchorTo(beside, panel, { placement: (this.getAttribute('placement') ?? 'top') as Placement, offset: 6 })
    // The description goes to the element that takes the focus, next to any description it already has.
    const described = this.#stand ? this : this.#control()
    const others = () => (described?.getAttribute('aria-describedby') ?? '').split(' ').filter((id) => id && id !== panel.id)
    described?.setAttribute('aria-describedby', [...others(), panel.id].join(' '))
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || event.defaultPrevented || isImeKey(event)) return
      // Used up here, so a dialog around the trigger stays open: the next Escape is for the dialog.
      event.preventDefault()
      this.hide()
    }
    document.addEventListener('keydown', onKey)
    this.#close = () => {
      document.removeEventListener('keydown', onKey)
      unplace()
      const rest = others().join(' ')
      if (rest) described?.setAttribute('aria-describedby', rest)
      else described?.removeAttribute('aria-describedby')
      if (own) panel.hidePopover()
      else panel.remove()
    }
  }

  hide(): void {
    this.#clear()
    this.#close?.()
    this.#close = null
  }

  #leave(): void {
    this.#clear()
    this.#exit = setTimeout(() => this.hide(), LEAVE_DELAY)
  }

  #clear(): void {
    clearTimeout(this.#enter)
    clearTimeout(this.#exit)
  }

  #trigger(): HTMLElement | null {
    return this.querySelector<HTMLElement>(':scope > :not(.ispa-tooltip)')
  }

  #control(): HTMLElement | null {
    const trigger = this.#trigger()
    return trigger?.matches(FOCUSABLE) ? trigger : (trigger?.querySelector<HTMLElement>(FOCUSABLE) ?? trigger)
  }

  #check(): void {
    const control = this.#control()
    if (!control?.matches(':disabled')) {
      this.#stand?.()
      this.#stand = null
    } else if (!this.#stand) {
      const before = control.style.pointerEvents
      control.style.pointerEvents = 'none'
      this.classList.add('ispa-tooltip__stand')
      this.tabIndex = 0
      this.#stand = () => {
        control.style.pointerEvents = before
        this.classList.remove('ispa-tooltip__stand')
        this.removeAttribute('tabindex')
      }
    }
  }
}
