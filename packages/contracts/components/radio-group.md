---
id: radio-group
status: beta
summary: Set of radios or joined button segments that holds the one chosen value.
anatomy: [root, radio, button]
api:
  props:
    modelValue: { type: string | number | boolean, default: null }
    options: { type: array, default: [] }
    disabled: { type: boolean, default: false }
    name: { type: string, default: '' }
    optionType: { type: string, default: default, values: [default, button] }
    buttonStyle: { type: string, default: outline, values: [outline, solid] }
    size: { type: string, default: base, values: [xs, sm, base, md, lg] }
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
replaces:
  antd: a-radio-group
  props: { value: modelValue, options: options, disabled: disabled, name: name, optionType: optionType, buttonStyle: buttonStyle, size: size }
  events: { change: change }
  values: { size: { small: xs, middle: base, large: lg } }
  unsupported: [autofocus]
---

# Radio group

`v-model` holds the chosen value, with its type kept: a number stays a number.

- `options`: values, or `{ label, value, disabled }`. `optionType="button"` renders them as joined segments.
- Or put `i-radio` or `i-radio-button` elements in the slot.
- `buttonStyle`: `outline` (default) colours the edge and text of the chosen segment, `solid` fills it.
- `size` is the height of button segments, on the control scale; `base` (32px) by default.
- `change` carries an event whose `target.value` is the chosen value, as ant-design-vue's group does.

## Keyboard

The group is one tab stop. Arrow keys go to the next or previous enabled radio and choose it, and wrap at the
ends. This is what browsers do for native radios; the group does it itself so that button segments behave the
same.

Name the group with `aria-label` or `aria-labelledby`.

## Replacing ant-design-vue

`a-radio-group`, with `a-radio` and `a-radio-button` inside. Sizes: `small` becomes `xs`, `middle` becomes
`base`.
