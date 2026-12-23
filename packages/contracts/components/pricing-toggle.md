---
id: pricing-toggle
status: beta
summary: Plan picker with a monthly or yearly billing switch, prices that roll like an odometer, and the feature list of the chosen plan.
anatomy: [root, cycle, note, plan, highlight, price, features, action]
api:
  props:
    plans: { type: array, default: [] }
    plan: { type: number, default: 0 }
    cycle: { type: string, default: monthly, values: [monthly, yearly] }
    currency: { type: string, default: VND }
    yearlyNote: { type: string, default: '' }
    name: { type: string, default: '' }
  slots: [action]
  events: ['update:plan', 'update:cycle', change]
states: [idle, hover, focus-visible, selected]
keyboard:
  - { keys: [ArrowRight, ArrowDown], action: 'in the billing switch or the plan list, choose and focus the next option', wraps: true }
  - { keys: [ArrowLeft, ArrowUp], action: 'in the billing switch or the plan list, choose and focus the previous option', wraps: true }
  - { keys: [Tab], action: 'move from the billing switch to the chosen plan, then to the action' }
aria:
  attributes: [aria-label, aria-checked, aria-live, aria-hidden]
motion:
  - part: highlight
    property: [translate, scale]
    duration: slow
    curve: spring
    reduced: sits on the chosen plan at once
  - part: price
    property: [translate]
    duration: slow
    curve: smooth
    reduced: shows the final digits at once
  - part: note
    property: [transform]
    duration: slower
    curve: spring
    reduced: does not move
  - part: features
    property: [opacity, transform]
    duration: slow
    curve: smooth
    stagger: 50ms
    reduced: appears at once
footprint: { width: fluid }
strings:
  ispa.pricing.cycle: Billing cycle
  ispa.pricing.monthly: Monthly
  ispa.pricing.yearly: Yearly
  ispa.pricing.plans: Plan
  ispa.pricing.recommended: Recommended
  ispa.pricing.per_month: per month
  ispa.pricing.per_year: per year
depends_on: [segmented, count, icon]
gate: [light, dark, 375px, keyboard, reduced-motion, axe, no-console-errors]
---

# Pricing toggle

The first expressive component. Inspired by Lucian UX/UI Prompt #056 (MIT). It is made for site pages: use it
under `data-motion="expressive"`.

## Plans

`plans` is a list of objects:

| Field | Meaning |
|---|---|
| `name` | Plan name |
| `hint` | One line under the name (optional) |
| `monthly` | Price per month when paying monthly |
| `yearly` | Price per month when paying yearly; the line under the price shows twelve times this value |
| `features` | List of short texts (optional) |
| `recommended` | `true` shows the "Recommended" tag beside the name (optional) |

`plan` is the index of the chosen plan, `cycle` is `monthly` or `yearly`. Prices are formatted as `currency`
(ISO 4217) for the active locale, without decimals. `yearlyNote` is a short tag beside the billing switch, for
example "2 months free"; empty hides it. `name` is the name of the plan radio buttons in a form; empty gives a
generated one.

## Behavior

- `plan` and `cycle` can be bound (`v-model:plan`, `v-model:cycle`) or left alone: the component then keeps the choice itself.
- The billing switch is a `segmented`. The plans are native radio buttons, so arrow keys and forms work without
  script.
- A plan card shows its selection with a ring at once. A soft highlight slides to the chosen card. It takes the new card's height at once and plays the change with `scale` from its top edge, so only `translate` and `scale` animate.
- Prices are `count` in odometer mode: on a switch, only the digits that change roll.
- The tag beside the switch wiggles once when yearly billing is chosen.
- Each plan has its own feature list; only the chosen plan's list is shown. The lines enter one after another when
  the plan changes, not when the page loads.
- The `action` slot sits under the features. In Vue it receives `plan` (the chosen plan object), `index` and
  `cycle`. In Blade it is inside the Alpine component, so it can read `selected`, `plan`, `cycle` and `yearly`.

## Events

`update:plan` and `update:cycle` carry the new value. `change` carries `{ plan, cycle }` after either changes.
In Alpine, `change` is dispatched with the same detail, and `x-model` on the tag binds the plan index.

## Accessibility

The feature lists sit in a polite live region, so a plan change is announced. Each price is read as its final
formatted value, never as digit columns. The highlight is decorative and hidden from assistive technology.

## Reduced motion

Nothing slides, rolls or wiggles: every part shows its final state at once.
