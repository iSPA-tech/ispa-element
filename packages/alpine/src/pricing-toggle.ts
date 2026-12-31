// Ported from Lucian UX/UI Prompt #056 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#056
// Port: the element script as an Alpine data component on the element core; the billing switch is ispaSegmented and
// the prices are x-ispa-count in odometer mode.
import { moveIndicator, observeIndicator, onRestored, type IndicatorBox } from '@ispa-tech/element-core'
import type { Magics } from './types.ts'

type Cycle = 'monthly' | 'yearly'
type Plan = { name?: string; monthly: number; yearly: number }

export type PricingToggleOptions = {
  /** One entry per plan card, in order: the two prices per month, and the name for texts that follow the choice. */
  plans?: Plan[]
  /** Index of the chosen plan. */
  plan?: number
  cycle?: Cycle
}

type State = { plan: number; cycle: Cycle; moved: boolean; wiggle: boolean }

/**
 * `x-data="ispaPricingToggle({ plans, plan, cycle })"` on the pricing toggle. Mirrors `i-pricing-toggle`.
 *
 * State for the markup: `plan` (bind the radio buttons with `x-model.number`), `cycle` (bind the billing switch
 * with `x-model`), `yearly`, `selected` (the chosen plan), `price(index)` for `x-ispa-count.odometer`, `moved`
 * (true after the first plan change, so feature lines enter then and not on load) and `wiggle` (the note's
 * animation class, cleared on `animationend`). The highlight (`[data-part="highlight"]`) slides to the chosen
 * `[data-part="plan"]`. Bind the plan index with `x-modelable="plan"`; a `change` event carries `{ plan, cycle }`.
 */
export function ispaPricingToggle(options: PricingToggleOptions = {}) {
  const plans = options.plans ?? []
  // DOM nodes and the observer live in plain variables: a proxied node or observer breaks native method calls.
  let root: HTMLElement | null = null
  let highlight: HTMLElement | null = null
  let stopObserving: (() => void) | null = null
  let stopRestored: (() => void) | null = null
  let readyFrame = 0
  // Where the highlight was last put: the start of the next move.
  let last: IndicatorBox | null = null
  let wiggleFrame = 0

  return {
    plan: options.plan ?? 0,
    cycle: (options.cycle === 'yearly' ? 'yearly' : 'monthly') as Cycle,
    moved: false,
    wiggle: false,

    get yearly(): boolean {
      return (this as unknown as State).cycle === 'yearly'
    },
    /** The chosen plan, or an empty object when the index is out of range. */
    get selected(): Partial<Plan> {
      return plans[(this as unknown as State).plan] ?? {}
    },
    /** Price per month of a plan in the current billing cycle, or null for an unknown plan. */
    price(this: State, index: number): number | null {
      const plan = plans[index]
      return plan ? (this.cycle === 'yearly' ? plan.yearly : plan.monthly) : null
    },

    init(this: Magics & State & { place(): void }) {
      root = this.$el
      highlight = root.querySelector<HTMLElement>('[data-part="highlight"]')
      // The observer tells us when the layout changed; place() does the measuring.
      stopObserving = observeIndicator(root, () => root?.querySelectorAll<HTMLElement>('[data-part="plan"]')[this.plan] ?? null, () => this.place())
      // The first placement has no transition; later moves do.
      if (typeof requestAnimationFrame === 'function') readyFrame = requestAnimationFrame(() => highlight?.setAttribute('data-ready', ''))

      // A browser that opens the page again chooses a radio, and the prices would still be those of the plan here.
      stopRestored = onRestored(root, (changed) => (changed as HTMLInputElement[]).forEach((radio) => radio.matches('[data-part="plan"] input[type="radio"]') && (radio.checked = Number(radio.value) === this.plan)))

      this.$watch('plan', () => {
        this.moved = true
        this.place()
        this.$dispatch('change', { plan: this.plan, cycle: this.cycle })
      })
      this.$watch('cycle', () => {
        this.$dispatch('change', { plan: this.plan, cycle: this.cycle })
        if (this.cycle !== 'yearly') return
        // Restart the note's animation even when it is still running.
        this.wiggle = false
        const start = () => {
          this.wiggle = true
        }
        if (typeof requestAnimationFrame !== 'function') return start()
        cancelAnimationFrame(wiggleFrame)
        wiggleFrame = requestAnimationFrame(start)
      })
    },

    /** Put the highlight on the chosen card. Offsets are relative to the fieldset, the positioned parent. */
    place(this: State) {
      const card = root?.querySelectorAll<HTMLElement>('[data-part="plan"]')[this.plan]
      if (!highlight) return
      highlight.hidden = !card
      if (!card) {
        last = null
        return
      }
      // Translate and scale only: the height changes at once and the scale plays the change (expressive layer rule).
      const next = { offset: card.offsetTop, size: card.offsetHeight }
      moveIndicator(highlight, last, next, { offset: '--y', size: '--h', scale: '--sy' })
      last = next
    },

    destroy() {
      if (typeof cancelAnimationFrame === 'function') {
        cancelAnimationFrame(readyFrame)
        cancelAnimationFrame(wiggleFrame)
      }
      stopObserving?.()
      stopObserving = null
      stopRestored?.()
      root = highlight = null
    },
  }
}
