---
id: box
status: beta
summary: Surface card that groups related content with a border, a soft shadow and even vertical spacing.
anatomy: [root]
api:
  props: {}
  slots: [default]
  events: []
states: [idle]
keyboard: []
aria:
  attributes: []
motion: []
footprint: { width: fluid }
strings: {}
depends_on: []
gate: [light, dark, 375px, keyboard, reduced-motion, axe, no-console-errors]
---

# Box

A plain container. The root is a `div` with the class `i-box`, kept as a stable hook for callers that target it.

- Children are spaced 0.625rem apart; the last child loses its bottom margin.
- The box has no role and no interaction. Give it a heading inside, or wrap it in a landmark, when it needs a name.
- Extra classes and attributes fall through to the root.
