---
id: select-option
status: beta
summary: One option of a select, written as an element instead of an entry of the options list.
anatomy: []
api:
  props:
    value: { type: string | number | boolean, default: null }
    label: { type: string, default: '' }
    disabled: { type: boolean, default: false }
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
  antd: a-select-option
  props: { value: value, label: label, disabled: disabled }
  unsupported: [selected, title, key]
---

# Select option

Data for the `i-select` around it: the select reads `value`, `label`, `disabled` and the content, and draws the
row. The element renders nothing itself.

`label` is the plain text of the option for search and type-ahead. Give it when the content is more than text.
