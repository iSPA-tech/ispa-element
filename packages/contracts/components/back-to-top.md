---
id: back-to-top
status: beta
summary: A round button that appears after the visitor has scrolled down and takes them back to the top of the page, with an optional ring showing how far they have read.
anatomy: [root, ring, icon]
api:
  props:
    threshold: { type: number, default: 400 }
    progress: { type: boolean, default: false }
    position: { type: string, default: end, values: [end, start] }
    label: { type: string, default: '' }
  slots: []
  events: []
states: [hidden, shown, hover, focus-visible, active]
keyboard:
  - { keys: [Enter, Space], action: scroll to the top and move focus into the page }
aria:
  attributes: [aria-label, aria-hidden]
motion:
  - { part: root, property: [opacity, translate], duration: base, curve: --ease-standard, reduced: appears at once }
footprint: { width: fixed, min_width: 44px, height: 44px }
strings:
  ispa.back-to-top.label: Back to top
depends_on: []
gate: [light, dark, 375px, keyboard, reduced-motion, axe, no-console-errors]
---

# Back to top

Inspired by Lucian UX/UI Prompt #343 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#343

A convenience for long pages (articles, policies, product lists). It is fixed to the bottom corner, and the page works
the same without it.

- `threshold`: how many pixels the visitor scrolls before the button appears (default 400).
- `position`: `end` (default) or `start`, the side of the corner in the reading direction, so it follows right-to-left.
- `progress`: draws a ring around the button that fills as the visitor reads down the page. It follows the scroll
  directly, with no easing.
- `label`: the accessible name. Falls back to the string `ispa.back-to-top.label`.
- While hidden the button is out of the tab order and hidden from assistive technology (`tabindex="-1"`,
  `aria-hidden="true"`, `data-state="hidden"`); when shown it is a normal button (`data-state="shown"`).
- A press scrolls to the top (instantly under reduced motion, smoothly otherwise) and moves keyboard focus to `main`
  (to the body when the page has no `main`), so the next Tab reaches the first control there. The control itself is not
  focused, because a search field would open the keyboard of a phone.
- On a page that cannot scroll the button never appears. Without JavaScript it never appears either.
- Next to a `float-button` on the same side it sits above that stack: its distance from the bottom is 16px plus the
  variable `--ispa-float-offset-end` (or `-start`), which the float button sets on the page's root element. Without a
  float button the variable is not set and nothing changes.
