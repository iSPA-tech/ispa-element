---
id: input-number
status: beta
summary: Number field with limits, a step, fixed decimals, and a formatter for units or grouping.
anatomy: [root, addon-before, field, input, controls, up, down, addon-after]
api:
  props:
    modelValue: { type: number | string, default: null }
    min: { type: number, default: -.inf }
    max: { type: number, default: .inf }
    step: { type: number | string, default: 1 }
    precision: { type: number, default: null }
    formatter: { type: function, default: null }
    parser: { type: function, default: null }
    size: { type: string, default: base, values: [xs, sm, base, md, lg] }
    placeholder: { type: string, default: '' }
    disabled: { type: boolean, default: false }
    readonly: { type: boolean, default: false }
    controls: { type: boolean, default: true }
    keyboard: { type: boolean, default: true }
    addonBefore: { type: string, default: '' }
    addonAfter: { type: string, default: '' }
    status: { type: string, default: '', values: ['', error, warning] }
  slots: [addonBefore, addonAfter]
  events: [update:modelValue, change, pressEnter, step, focus, blur]
states: [idle, hover, focus, disabled, readonly, error, warning]
keyboard:
  - { keys: [ArrowUp, ArrowDown], action: 'one step up or down, within min and max' }
  - { keys: [Shift+ArrowUp, Shift+ArrowDown], action: ten steps }
  - { keys: [Enter], action: 'clamp and round the typed text, then emit pressEnter' }
aria:
  role: spinbutton
  attributes: [aria-valuenow, aria-valuemin, aria-valuemax, aria-invalid, aria-label]
motion:
  - part: field
    property: [box-shadow, background-color]
    duration: fast
    curve: standard
    reduced: changes state at once
  - part: controls
    property: [opacity]
    duration: fast
    curve: standard
    reduced: appears at once
footprint: { width: fixed, min_width: '90px by default; a width class on the root changes it', height: '24px xs, 28px sm, 32px base, 36px md, 40px lg' }
strings:
  ispa.input-number.increase: Increase
  ispa.input-number.decrease: Decrease
depends_on: []
gate: [light, dark, 375px, keyboard, reduced-motion, axe, no-console-errors]
replaces:
  antd: a-input-number
  props: { value: modelValue, min: min, max: max, precision: precision, placeholder: placeholder, step: step, disabled: disabled, readonly: readonly, formatter: formatter, parser: parser, addonAfter: addonAfter, addonBefore: addonBefore, status: status, size: size, controls: controls, keyboard: keyboard, name: name }
  events: { change: change, pressEnter: pressEnter, step: step }
  slots: { addonBefore: addonBefore, addonAfter: addonAfter }
  values: { size: { small: xs, middle: base, large: lg } }
  unsupported: [stringMode, decimalSeparator, bordered, autofocus, prefix]
---

# Input number

A field for one number. `v-model` holds a number, or `null` when the field is empty.

## Typing

- The text stays as typed. Every text that is a number inside `min` and `max` is reported at once
  (`update:modelValue`, then `change`, both with the number), as ant-design-vue does.
- Leaving the field, or Enter, settles it: the number is clamped to `min` and `max` and rounded to `precision`,
  and text that is not a number goes back to the last value.
- The decimal mark is a dot.

## Stepping

Arrow up and down step by `step`; with Shift, by ten steps. The two buttons appear on hover and focus and do the
same for the pointer; they are not tab stops. A step keeps the decimals of `step` and never shows binary noise
(0.1 + 0.2 is 0.3). From an empty field the first step lands on `min`, or one step from zero without a minimum.

## Formatting

`precision` fixes the number of decimals shown. `formatter` turns the value into the text shown while the field
does not have the focus (a unit, digit grouping); `parser` turns typed text back into a number. With a formatter
and no parser, the plain number is edited and the formatted one comes back on leaving.

## In a form

It reports change and blur to the form item through the plugin option `formField`, like `i-input`.

## Sizes

The control scale: `xs` 24px, `sm` 28px, `base` 32px (default), `md` 36px, `lg` 40px. The width is 90px unless a
class on the root sets another (`class="w-full"`).

## Replacing ant-design-vue

`a-input-number`. Sizes: `small` becomes `xs`, `middle` becomes `base`. `stringMode` has no twin.

## Expressive

Under `data-motion="expressive"` the focus outline grows in from 0 over `duration-fast` (150ms) instead of appearing at once. Nothing changes without the switch.
