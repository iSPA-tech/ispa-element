---
id: list-item-meta
status: beta
summary: Title and description of a list item, with an optional avatar before them.
anatomy: [root, avatar, title, description]
api:
  props:
    title: { type: string, default: '' }
    description: { type: string, default: '' }
  slots: [avatar, title, description]
  events: []
states: [idle]
keyboard: []
aria:
  role: none
  attributes: []
motion: []
footprint: { width: fluid }
strings: {}
depends_on: []
gate: [light, dark, 375px, reduced-motion, axe, no-console-errors]
replaces:
  antd: a-list-item-meta
  props: { title: title, description: description }
  slots: { avatar: avatar, title: title, description: description }
---

# List item meta

The ant-design `a-list-item-meta`: a 600 weight title over a muted description, with the avatar slot before them.
Slots override the props.

## Expressive

No expressive effect of its own.
