---
id: select-opt-group
status: beta
summary: Heading over a group of select options written as elements.
anatomy: []
api:
  props:
    label: { type: string, default: '' }
  slots: [default]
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
  antd: a-select-opt-group
  props: { label: label }
  unsupported: [key]
---

# Select option group

Put `i-select-option` elements inside; `label` is the heading the select shows above them. The element renders
nothing itself.
