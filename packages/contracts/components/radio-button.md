---
id: radio-button
status: beta
summary: One choice of a radio group, drawn as a segment of a joined row of buttons.
anatomy: [root, input, label]
api:
  props:
    value: { type: string | number | boolean, default: null }
    disabled: { type: boolean, default: false }
  slots: [default]
  events: [change]
states: [off, on, hover, focus-visible, disabled]
keyboard:
  - { keys: [Space], action: choose the focused segment }
aria:
  attributes: [aria-label]
motion:
  - part: root
    property: [background-color, color, box-shadow]
    duration: fast
    curve: standard
    reduced: changes state at once
footprint: { width: fixed, min_width: 'the label plus 30px at base', height: '24px xs, 28px sm, 32px base, 36px md, 40px lg, from the group' }
strings: {}
depends_on: []
gate: [light, dark, 375px, keyboard, reduced-motion, axe, no-console-errors]
replaces:
  antd: a-radio-button
  props: { value: value, disabled: disabled }
  events: { change: change }
  unsupported: [autofocus]
---

# Radio button

A radio drawn as a segment. Put several in an `i-radio-group`: they join into one row, and the group's `size`
and `buttonStyle` set their height and whether the chosen one is filled (`solid`) or outlined (`outline`).

The native radio is kept for the keyboard and for assistive technology; the segment shows its focus ring.

## Expressive

No expressive effect of its own: its colour transition follows the shorter preset durations under `data-motion="expressive"`.
