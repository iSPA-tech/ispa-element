---
id: radio-group
status: beta
summary: Set of radios or joined button segments that holds the one chosen value.
anatomy: [root, radio, button, card]
api:
  props:
    modelValue: { type: string | number | boolean, default: null }
    options: { type: array, default: [] }
    disabled: { type: boolean, default: false }
    name: { type: string, default: '' }
    optionType: { type: string, default: default, values: [default, button, card] }
    buttonStyle: { type: string, default: outline, values: [outline, solid] }
    size: { type: string, default: base, values: [xs, sm, base, md, lg] }
    cols: { type: number, default: 1 }
  slots: [default]
  events: [update:modelValue, change]
states: [idle, disabled]
keyboard:
  - { keys: [ArrowDown, ArrowRight], action: 'go to the next enabled radio and choose it', wraps: true }
  - { keys: [ArrowUp, ArrowLeft], action: 'go to the previous enabled radio and choose it', wraps: true }
  - { keys: [Tab], action: 'enter and leave the group: it is one tab stop' }
  - { keys: [Space], action: choose the focused radio }
aria:
  role: radiogroup
  item_role: radio
  attributes: [aria-label, aria-labelledby]
motion: []
footprint: { width: fluid, height: 'button segments: 24px xs, 28px sm, 32px base, 36px md, 40px lg' }
strings: {}
depends_on: [radio, radio-button]
gate: [light, dark, 375px, keyboard, reduced-motion, axe, no-console-errors]
---

# Radio group

`v-model` holds the chosen value, with its type kept: a number stays a number.

- `options`: values, or `{ label, value, disabled }`. `optionType="button"` renders them as joined segments.
- Or put `i-radio` or `i-radio-button` elements in the slot.
- `buttonStyle`: `outline` (default) colours the edge and text of the chosen segment, `solid` fills it.
- `size` is the height of button segments, on the control scale; `base` (32px) by default.
- `optionType="card"` renders each option as a bordered card with a radio dot, the label in bold and the
  `description` under it. An option may carry `description` and `extra`, a short right-aligned text such as a price.
  The chosen card has a primary ring. The whole card is the label, so a click anywhere chooses; the radio inside is
  native, so the keyboard and forms behave as for plain radios.
- `cols` is the number of card columns from 640px up. Below 640px the cards are one column. It is read only for
  cards.
- `change` carries an event whose `target.value` is the chosen value.

## Keyboard

The group is one tab stop. Arrow keys go to the next or previous enabled radio and choose it, and wrap at the
ends. This is what browsers do for native radios; the group does it itself so that button segments behave the
same.

Name the group with `aria-label` or `aria-labelledby`.
