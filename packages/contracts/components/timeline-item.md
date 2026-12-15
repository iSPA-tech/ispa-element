---
id: timeline-item
status: beta
summary: One event of a timeline, with its dot in a state or palette colour and its content beside the dot.
anatomy: [root, dot, line, line-fill, content]
api:
  props:
    color: { type: string, default: blue }
  slots: [default]
  events: []
states: [idle, lit]
keyboard: []
aria:
  role: listitem
  attributes: []
motion: []
footprint: { width: fluid, min_width: 'the dot and 24px of space for the line' }
strings: {}
depends_on: []
gate: [light, dark, 375px, reduced-motion, axe, no-console-errors]
replaces:
  antd: a-timeline-item
  props: { color: color }
  slots: { default: default }
  unsupported: [dot, label, position, pending]
---

# Timeline item

The line runs down from the dot to the next item and is left out after the last one.

- `color`: `blue` (default), `green`, `red`, `gray`, or a state name (`success`, `error`, `warning`, `processing`).
  Any other hex or rgb colour fills the dot; an unknown name draws the default.
- The dot is decoration: the item's text carries the meaning, so a colour never stands alone.

## Expressive

No expressive effect of its own.

Inside a timeline with `progress` the item carries `data-state` (`lit` or `idle`) and its line has a fill; see the timeline.
