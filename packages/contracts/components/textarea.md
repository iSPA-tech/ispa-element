---
id: textarea
status: beta
summary: Multi-line text field that can grow with its text and show a character count.
anatomy: [root, field, textarea, count]
api:
  props:
    modelValue: { type: string | number, default: null }
    defaultValue: { type: string | number, default: null }
    rows: { type: number | string, default: 2 }
    autoSize: { type: boolean | object, default: false }
    placeholder: { type: string, default: '' }
    disabled: { type: boolean, default: false }
    readonly: { type: boolean, default: false }
    maxlength: { type: number | string, default: null }
    showCount: { type: boolean, default: false }
    status: { type: string, default: '', values: ['', error, warning] }
  slots: []
  events: [update:modelValue, change, input, pressEnter, focus, blur]
states: [idle, hover, focus, disabled, readonly, error, warning]
keyboard:
  - { keys: [Enter], action: add a line and emit pressEnter }
aria:
  attributes: [aria-invalid, aria-label]
motion:
  - part: field
    property: [box-shadow, background-color]
    duration: fast
    curve: standard
    reduced: changes state at once
footprint: { width: fluid, height: '22px a row plus 10px; one row is 32px' }
strings: {}
depends_on: []
gate: [light, dark, 375px, keyboard, reduced-motion, axe, no-console-errors]
replaces:
  antd: a-textarea
  props: { value: modelValue, defaultValue: defaultValue, rows: rows, placeholder: placeholder, maxlength: maxlength, autoSize: autoSize, disabled: disabled, readonly: readonly, showCount: showCount, status: status, spellcheck: spellcheck, name: name }
  events: { change: change, pressEnter: pressEnter, input: input }
  unsupported: [allowClear, autofocus, size, bordered, addonAfter, prefix]
---

# Textarea

A text field for several lines. `v-model` holds its text.

- `rows` sets the height. The person may drag the corner to resize it.
- `autoSize` makes it grow with the text instead: `true`, or `{ minRows, maxRows }` to bound it. Above
  `maxRows` it scrolls. The corner handle is gone, because the height follows the text.
- `showCount` shows the number of characters under the field, and the limit with `maxlength`. Characters are
  counted as a person counts them.
- `change` and `input` carry the native event on every keystroke, as ant-design-vue's textarea does. Nothing is
  emitted while an input method composes.

A row is 22px and the box adds 10px, so one row is as tall as a `base` control (32px).

In a form it reports change and blur to the form item through the plugin option `formField`, like `i-input`.
`class` and `style` go to the root; every other attribute goes to the native textarea.

## Expressive

Under `data-motion="expressive"` the focus outline grows in from 0 over `duration-fast` (150ms) instead of appearing at once. Nothing changes without the switch.
