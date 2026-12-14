---
id: checkbox-group
status: beta
summary: Set of checkboxes that holds the list of chosen values.
anatomy: [root, checkbox]
api:
  props:
    modelValue: { type: array, default: [] }
    options: { type: array, default: [] }
    disabled: { type: boolean, default: false }
    name: { type: string, default: '' }
  slots: [default]
  events: [update:modelValue, change]
states: [idle, disabled]
keyboard:
  - { keys: [Tab], action: move from box to box }
  - { keys: [Space], action: toggle the focused box }
aria:
  role: group
  attributes: [aria-label, aria-labelledby]
motion: []
footprint: { width: fluid }
strings: {}
depends_on: [checkbox]
gate: [light, dark, 375px, keyboard, reduced-motion, axe, no-console-errors]
replaces:
  antd: a-checkbox-group
  props: { value: modelValue, options: options, disabled: disabled, name: name }
  events: { change: change }
  unsupported: [multiple, size]
---

# Checkbox group

`v-model` holds an array of the chosen values, in the order they were chosen.

- `options`: values, or `{ label, value, disabled }`. A bare value is its own label.
- Or put `i-checkbox` elements with a `value` in the slot, for your own layout.
- `change` carries the new array, as ant-design-vue's group does.
- `disabled` disables every box.

Name the group with `aria-label` or `aria-labelledby`.
