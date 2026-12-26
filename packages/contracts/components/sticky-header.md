---
id: sticky-header
status: beta
summary: The site's header, stuck to the top of the window, that slides away while the visitor scrolls down and comes back as soon as they scroll up.
anatomy: [root]
api:
  props:
    hide: { type: boolean, default: true }
    offset: { type: number, default: 64 }
    elevate: { type: boolean, default: true }
    as: { type: string, default: header }
  slots: [default]
  events: []
states: [top, pinned, hidden]
keyboard: []
aria:
  attributes: []
motion:
  - { part: root, property: [translate], duration: base, curve: --ease-standard, reduced: appears at once }
footprint: { width: fluid, height: 'the height of its content; it keeps its place in the page flow' }
strings: {}
depends_on: []
gate: [light, dark, 375px, keyboard, reduced-motion, axe, no-console-errors]
---

# Sticky header

The frame for the site's own header content (logo, menu, buttons). It is `sticky top-0`, so without JavaScript it is a
plain sticky header and nothing jumps. The header keeps its place in the page flow in every state, so the content
below never moves.

- `hide`: slide the header away while the visitor scrolls down and bring it back on the way up (default `true`). With
  `false` it simply stays.
- While it shows, its height is set as `--ispa-header-offset` on the root element, for a sticky element under it.
- `offset`: pixels from the top before hiding is allowed (default 64), so a short scroll never hides it.
- `elevate`: a bottom border and a soft shadow once the page has scrolled (default `true`). The border space is always
  reserved, so nothing shifts when it appears.
- `as`: the element, `header` by default (`nav` or `div` work too).
- `data-state` is `top` (page at the very top), `pinned` (shown) or `hidden`.
- Keyboard focus moving into the header shows it at once, and it stays shown while focus is inside it. An open
  `<details>` or a control with `aria-expanded="true"` inside it keeps it shown too, so an open menu never slides away.
