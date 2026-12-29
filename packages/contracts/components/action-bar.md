---
id: action-bar
status: beta
summary: A bar pinned to the bottom of the window that offers the next step for unsaved changes or for the rows that are selected.
anatomy: [root, message, actions]
api:
  props:
    modelValue: { type: boolean, default: false }
    variant: { type: string, default: unsaved, values: [unsaved, bulk] }
    count: { type: number, default: 0 }
    message: { type: string, default: '' }
  slots: [default, actions]
  events: []
states: [closed, open]
keyboard:
  - { keys: [Tab], action: move through the buttons the page put in the bar }
  - { keys: [Enter, Space], action: press the focused button }
aria:
  role: status
  attributes: [aria-live, inert]
motion:
  - { part: root, property: [translate, opacity], duration: base, curve: --ease-smooth, reduced: appears at once }
footprint: { width: fluid, height: 'its content; fixed to the bottom of the window, never in the page flow' }
strings:
  ispa.action-bar.unsaved: You have unsaved changes
  ispa.action-bar.selected: '{n} selected'
depends_on: []
gate: [light, dark, 375px, keyboard, reduced-motion, axe, no-console-errors]
---

# Action bar

A bar that appears when there is something to act on: the form has unsaved changes (`unsaved`) or some rows are
selected (`bulk`). The page decides when it is open and supplies the buttons in the `actions` slot.

- `modelValue` (Vue `v-model`, Blade `open`) is whether the bar is shown. Closed, it is `hidden` and `inert`, so it
  cannot be reached with the keyboard. The bar never changes `modelValue` itself and sends no event: the page's own
  buttons close it.
- The message is a polite live region. `unsaved` says "You have unsaved changes"; `bulk` says "{n} selected" from
  `count` (`0` reads "0 selected"). `message` or the default slot replaces the text.
- While it shows it sets `--ispa-action-bar-offset`, so the offline bar, the float buttons and the messages stack above
  it. When it closes with the focus inside, the focus goes back to where it came from.
- It never takes focus and does not react to Escape: the page decides how to leave the state, with its own buttons.
- It is fixed to the bottom of the window, so it never moves the page. Add bottom padding to the page while it is
  open, so the bar does not cover the last lines or the primary action.
- In Blade, send `ispa-action-bar` with `{ open, count }` (for example `$dispatch('ispa-action-bar', { open: true })`)
  to open, close or update it. A `count` rewrites the default `bulk` text only, never a `message` or the slot.

## Expressive

Under `data-motion="expressive"` the bar slides up 8px and fades in over 200ms.
