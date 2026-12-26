---
id: plan-compare
status: beta
summary: A table that compares plans feature by feature, with a "differences only" switch and an optional seat calculator.
anatomy: [root, toolbar, differences-toggle, seats, region, table, plan-header, group, row, cell, total]
api:
  props:
    plans: { type: array, default: [] }
    features: { type: array, default: [] }
    values: { type: object, default: {} }
    differencesOnly: { type: boolean, default: false }
    seats: { type: number, default: null }
    currency: { type: string, default: USD }
    locale: { type: string, default: '' }
    label: { type: string, default: '' }
  slots: []
  events: [update:differencesOnly, update:seats]
states: [default, differences-only, highlighted-plan, focus-visible]
keyboard:
  - { keys: [Tab], action: 'reach the scroll region, the switch, the seat field and the plan buttons' }
  - { keys: [ArrowLeft, ArrowRight, ArrowUp, ArrowDown], action: scroll the focused region }
  - { keys: [Space], action: toggle "Show differences only" }
aria:
  role: 'region (the scroll area), table'
  attributes: [aria-label, scope]
motion: []
footprint: { width: fluid, min_width: 320px, height: 'its rows; the table scrolls sideways inside its own region, the page never does' }
strings:
  ispa.plan-compare.differences: Show differences only
  ispa.plan-compare.included: Included
  ispa.plan-compare.not-included: Not included
  ispa.plan-compare.seats: Seats
  ispa.plan-compare.total: Total
  ispa.plan-compare.per-seat: '+ {price} per seat'
  ispa.plan-compare.for-one-seat: for 1 seat
  ispa.plan-compare.for-seats: 'for {n} seats'
  ispa.plan-compare.plan: Plan
  ispa.plan-compare.recommended: Recommended
  ispa.plan-compare.label: Compare plans
depends_on: []
gate: [light, dark, 375px, keyboard, reduced-motion, axe, no-console-errors]
---

# Plan compare

A real table: one column per plan, one row per feature. Use it under the pricing cards, when buyers need to see what
each plan includes.

- `plans`: `{ id, name, price, priceLabel?, period?, description?, highlight?, seatPrice?, ctaLabel?, ctaHref? }`.
  `price: null` shows `priceLabel` instead of a number (for "Contact us"). The highlighted plan gets a ring and a
  "Recommended" badge. An `id` is a text or a number, and `price` and `seatPrice` can be numeric text ("29.00"), as an
  API sends them. A whole price has no decimals, any other price has two. A `ctaHref` that would run code
  (`javascript:`) is dropped, with its button.
- `features`: `{ id, label, group? }`, in the order to show them. A `group` adds a heading row the first time it is
  seen, and a heading with no visible row under it is hidden.
- `values`: `values[featureId][planId]` is `true` (a check), `false` or missing (a dash), or a string or number shown as text.
  The check and the dash carry the words "Included" and "Not included" for screen readers.
- `differencesOnly` hides the rows where every plan has the same value, so the plans' real differences stand out.
  Without JavaScript every row is shown. The hide is done by the component, not by the server.
- `seats`: `null` hides the calculator. A number shows a seat field and a total row: `price + seatPrice × seats` for
  each plan, formatted with `currency` and `locale` (default: the app locale). A plan with no `price` shows its
  `priceLabel`; a plan with no `seatPrice` adds nothing for seats. A seat count below 1 is raised to 1.
- While seats are counted, a plan header shows its price per seat and the total row says for how many seats.
- Below the `sm` breakpoint, once the script runs, one plan is compared at a time, chosen in a "Plan" select.
- The table is inside a labelled region that scrolls sideways on its own and can take the focus, so a narrow screen
  never scrolls the page. The first column stays in view while the plans scroll.
