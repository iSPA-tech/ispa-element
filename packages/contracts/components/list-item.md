---
id: list-item
status: beta
summary: One record of a list, with its content, and an optional block of actions or extra content at the end.
anatomy: [root, content, actions]
api:
  props: {}
  slots: [default, actions, extra]
  events: []
states: [idle]
keyboard: []
aria:
  role: listitem
  attributes: []
motion: []
footprint: { width: fluid, min_width: 'rows have 12px of space above and below' }
strings: {}
depends_on: []
gate: [light, dark, 375px, reduced-motion, axe, no-console-errors]
replaces:
  antd: a-list-item
  slots: { default: default, actions: actions, extra: extra }
---

# List item

The ant-design `a-list-item`: the default slot is the content. The `actions` slot is a row of small actions under the
content, and `extra` is a block at the end (a picture).

## Expressive

No expressive effect of its own.
