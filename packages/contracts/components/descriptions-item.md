---
id: descriptions-item
status: beta
summary: One label and value pair of a descriptions list.
anatomy: []
api:
  props:
    label: { type: string, default: '' }
    span: { type: number, default: 1 }
  slots: [default, label]
  events: []
states: []
keyboard: []
aria:
  attributes: []
motion: []
footprint: { width: fluid }
strings: {}
depends_on: []
gate: []
replaces:
  antd: a-descriptions-item
  props: { label: label, span: span }
  slots: { label: label }
  unsupported: [labelStyle, contentStyle]
---

# Descriptions item

Data for the `i-descriptions` around it: the list reads `label`, `span` and the content, and draws the pair itself.
The element renders nothing on its own.

`label` is the label as text. Use the `label` slot for markup. The content goes in the default slot.
