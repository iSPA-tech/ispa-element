---
id: float-button
status: beta
summary: Round buttons fixed to a corner of the screen for contact actions such as a call, a chat or an email, alone or behind one button that opens them.
anatomy: [root, trigger, list, item, icon]
api:
  props:
    items: { type: array, default: [] }
    position: { type: string, default: end, values: [end, start] }
    group: { type: boolean, default: false }
    label: { type: string, default: '' }
  slots: []
  events: [select]
states: [closed, open]
keyboard:
  - { keys: [Escape], action: 'with group: close the stack and move the focus back to the main button' }
aria:
  attributes: [aria-label, aria-expanded, aria-controls, inert]
motion:
  - { part: item, property: [opacity, translate], duration: fast, curve: --ease-standard, reduced: appears at once }
footprint: { width: fixed, min_width: 48px, height: '48px for each button, and 12px between them' }
strings:
  ispa.float-button.label: Contact
  ispa.float-button.close: Close
depends_on: [icon]
gate: [light, dark, 375px, keyboard, reduced-motion, axe, no-console-errors]
---

# Float button

Inspired by Lucian UX/UI Prompt #450 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#450

For the call, chat and email buttons that follow a visitor down the page. Put it once in the layout.

- `items`: a list of `{ label, href?, icon?, path?, tone? }`. `label` is the name of the button. `icon` is a name from the
  icon registry; `path` is a raw 24px icon path and wins over `icon`. `tone` is `primary`, `neutral` (default) or
  `success`. An item with an `href` is a link (`tel:`, `mailto:`, `https:` or a path); a value that would run
  code (`javascript:`, `vbscript:`, `data:`, also with spaces or control characters in it) is dropped by `safeHref` (core). An item with no `href` is a button: Vue emits `select` with the index and the item, and the
  Blade view raises `ispa-float-button-select` with `detail: { index }`.
- Each button is a 48px circle with the icon and the label as its accessible name. On a mouse the label also shows as a
  tooltip.
- `position`: `end` (default) or `start`, the side of the bottom corner in the reading direction.
- `group`: the buttons sit behind one main button named by `label` (`ispa.float-button.label`, or `ispa.float-button.close`
  while open) that has `aria-expanded` and `aria-controls`. Closed, the buttons are `inert`: out of the tab order and
  hidden from assistive technology. Escape closes the stack and returns the focus to the main button; so do a press outside
  and the choice of a button. Use a group for more than three buttons.
- The stack is fixed at 16px from the edge and keeps clear of the device's safe area at the bottom
  (`env(safe-area-inset-bottom)`).
- Together with `back-to-top`: the script sets `--ispa-float-offset-end` (or `-start`) on the page's root element to the
  height of the stack plus 12px, and `back-to-top` on the same side adds it to its distance from the bottom. The two
  stack instead of overlapping, and without a float button the offset is 0. The variable is removed when the component is
  removed.
- Keep it short: at 320px a tall stack still leaves the page's own buttons uncovered only when the stack has at most
  three buttons or uses `group`.

## Expressive

A group opens with the buttons rising and fading in one after the other, 30ms apart. Under reduced motion it opens at
once.
