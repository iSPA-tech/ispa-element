---
id: timeline
status: beta
summary: Vertical list of events in order, each with a coloured dot on a line.
anatomy: [root]
api:
  props:
    mode: { type: string, default: left, values: [left] }
  slots: [default]
  events: []
states: [idle]
keyboard: []
aria:
  role: list
  attributes: []
motion: []
footprint: { width: fluid }
strings: {}
depends_on: [timeline-item]
gate: [light, dark, 375px, reduced-motion, axe, no-console-errors]
replaces:
  antd: a-timeline
  props: { mode: mode }
  slots: { default: default }
  unsupported: [pending, pendingDot, reverse, items]
---

# Timeline

The ant-design `a-timeline`, with the dot and the line on the left (`mode="left"`, the only layout the admin uses).
Put `i-timeline-item` elements inside it. `alternate` and `right` layouts, `pending`, `reverse` and `items` are not
supported: the codemod reports them.

## Expressive

No expressive effect of its own.
