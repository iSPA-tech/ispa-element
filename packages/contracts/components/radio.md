---
id: radio
status: beta
summary: One choice of a radio group, drawn as a dot with a label.
anatomy: [root, input, label]
api:
  props:
    value: { type: string | number | boolean, default: null }
    disabled: { type: boolean, default: false }
    checked: { type: boolean, default: false }
  slots: [default]
  events: [change]
states: [off, on, hover, focus-visible, disabled]
keyboard:
  - { keys: [Space], action: choose the focused radio }
aria:
  attributes: [aria-label]
motion:
  - part: input
    property: [box-shadow]
    duration: fast
    curve: standard
    reduced: changes state at once
footprint: { width: fixed, min_width: '16px dot, plus the label', height: '16px dot; the row is one line of text' }
strings: {}
depends_on: []
gate: [light, dark, 375px, keyboard, reduced-motion, axe, no-console-errors]
replaces:
  antd: a-radio
  props: { value: value, disabled: disabled, checked: checked }
  events: { change: change }
  unsupported: [autofocus, name]
---

# Radio

A native radio with the element look. Use it inside an `i-radio-group`, which holds the value: the radio whose
`value` equals the group's value is chosen. The slot is the label.

Outside a group, `checked` sets the state and `change` (the native event) tells the page it was chosen.

`class` and `style` go to the label; every other attribute goes to the native radio.

## Expressive

Under `data-motion="expressive"` the dot grows with `ease-spring` over `duration-base` (240ms). Nothing changes without the switch.
