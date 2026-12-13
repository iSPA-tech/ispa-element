---
id: button
status: beta
summary: Action button that also renders as a link, with colour variants, five sizes and a loading state.
anatomy: [root, spinner, icon, left, label, right]
api:
  props:
    variant:
      type: string
      default: default
      values: [default, neutral, primary, ghost, muted, secondary, success, warning, danger, info, tone-success, tone-warning, tone-danger, tone-info, gray, red, yellow, green, blue, indigo, purple, pink]
    shape: { type: string, default: default, values: [default, flat, circle] }
    size: { type: string, default: sm, values: [xs, sm, base, md, lg] }
    loading: { type: boolean, default: false }
    disabled: { type: boolean, default: false }
    block: { type: boolean, default: false }
    as: { type: string, default: button, values: [button, a, router-link] }
    to: { type: string | object | array, default: null }
    href: { type: string, default: '' }
    nativeType: { type: string, default: button, values: [button, submit, reset] }
    ariaLabel: { type: string, default: '' }
    title: { type: string, default: '' }
  slots: [icon, left, default, right]
  events: [click]
states: [idle, hover, focus-visible, disabled, loading]
keyboard:
  - { keys: [Enter, Space], action: activate the button }
  - { keys: [Enter], action: follow the link when rendered as a link }
aria:
  role: button
  attributes: [aria-disabled, aria-busy, aria-label]
motion:
  - part: root
    property: [background-color, color, opacity, box-shadow]
    duration: 150ms
    curve: cubic-bezier(0.4, 0, 0.2, 1)
    reduced: changes state at once
  - part: spinner
    property: [transform]
    duration: 1s
    curve: linear
    reduced: the tokens base rule clamps the turn to 0.01ms, so the ring no longer reads as moving
footprint: { width: fluid, height: '26px xs, 28px sm, 32px base, 36px md, 40px lg' }
strings: {}
depends_on: []
gate: [light, dark, 375px, keyboard, reduced-motion, axe, no-console-errors]
---

# Button

## Variants

- `default` and `neutral`: surface fill with a strong inset ring. The standard secondary action.
- `primary`: brand fill. One per view.
- `ghost`, `muted`, `secondary`: transparent until hovered.
- `success`, `warning`, `danger`, `info` (also `tone-*`): soft status fill with ink text.
- `gray`, `red`, `yellow`, `green`, `blue`, `indigo`, `purple`, `pink`: raw palette colours, kept for existing call sites.
- An unknown variant renders as `gray`.

## Rendered element

| Condition | Element |
|---|---|
| no `to`, `as="button"` | `<button type="nativeType">` |
| `as="a"` | `<a href>` |
| `to` set, or `as="router-link"`, with the plugin option `router: true` and vue-router installed in the app | `RouterLink` |
| `to` set, or `as="router-link"`, otherwise | `<a>`; `href` is `to` when `to` is a string |

The package never imports vue-router. It uses the `RouterLink` component the application registered.

## Disabled and loading

`loading` implies disabled. A disabled button sets `aria-disabled="true"`, ignores pointer events, and emits no
`click`. A native button also gets `disabled`; a link gets `tabindex="-1"`. While loading, the button sets
`aria-busy="true"` and a spinner replaces the `icon` slot.

## Focus

The button adds no focus classes. The focus indicator is the outline from the tokens base rule
(`:focus-visible`), and the button must never remove it.

## Slots

Order inside the button: `icon` (or the spinner), `left`, `default`, `right`. An icon-only button needs `ariaLabel`.
