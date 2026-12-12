---
id: fixture
status: beta
summary: A fixture control that toggles a value.
anatomy: [root, thumb]
api:
  props:
    modelValue: { type: boolean, default: false }
    size: { type: string, values: [sm, md], default: md, since: 2.0.0 }
  slots: [default]
  events: [update:modelValue]
states: [idle, hover, focus-visible, checked, disabled]
keyboard:
  - { keys: [Space, Enter], action: toggle }
  - { keys: [ArrowLeft, ArrowRight], action: move focus, wraps: true }
aria:
  role: switch
  attributes: [aria-checked, aria-disabled]
motion:
  - part: thumb
    property: [transform]
    duration: base
    curve: spring
    reduced: jump to the final position
footprint: { width: fixed, min_width: 2.5rem, height: 1.5rem }
strings:
  label: Toggle
depends_on: [box]
gate: [light, dark, keyboard, axe]
replaces:
  antd: a-switch
  props: { checked: modelValue }
  events: { change: update:modelValue }
  slots: { checkedChildren: default }
  unsupported: [loading]
---

# Fixture

Body text is free prose and ignored by the schema.
