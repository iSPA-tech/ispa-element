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
    look: { type: string, default: default, values: [default, stepper] }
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
  attributes: [aria-valuenow, aria-valuemin, aria-valuemax, aria-invalid, aria-describedby, aria-label]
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
footprint: { width: fixed, min_width: '90px by default, 144px with look stepper; a width class on the root changes it', height: '24px xs, 28px sm, 32px base, 36px md, 40px lg' }
strings:
  ispa.input-number.increase: Increase
  ispa.input-number.decrease: Decrease
depends_on: []
gate: [light, dark, 375px, keyboard, reduced-motion, axe, no-console-errors]
---

# Input number

A field for one number. `v-model` holds a number, or `null` when the field is empty.

## Typing

- The text stays as typed. Every text that is a number inside `min` and `max` is reported at once
  (`update:modelValue`, then `change`, both with the number).
- Leaving the field, or Enter, settles it: the number is clamped to `min` and `max` and rounded to `precision`,
  and text that is not a number goes back to the last value.
- Vue and React: a form that is submitted while the person is still in the field settles it first in the same way, so what is sent
  is what the field shows. When the page has the new number only with a later render, the submit is made again after it: the page
  hears one `submit`. A React page that does not take the number gets the submit after a second.
- A value that the page sets while the field has the focus (a reset) replaces the typed text, unless the text already says
  that number.
- The decimal mark is a dot. React Native and Flutter also read a decimal comma, the only mark on the decimal keypad of a phone in Vietnamese; a text with more than one mark is unreadable.

## What the limits do to a typed value

`min` and `max` correct, they do not report. The number that was typed is replaced without a message, so neither a rule of the form nor the server ever sees it:

| Adapter | While typing | Leaving the field, or Enter | Sent without either (`requestSubmit()` in a script) |
|---|---|---|---|
| Vue, React | a number out of range is not reported; the value stays the last one in range | the value becomes the nearest limit, and is reported | the same as on leaving the field |
| React Native, Flutter | the same | the same, and also a press on a control of the package (React Native) or a tap outside the field (Flutter) before its handler runs | the last value in range, not the text in the field: leave the field first (`Keyboard.dismiss()`, `unfocus()`) and send after the next render. A number that is still being typed when its screen goes is not reported |
| Blade with Alpine | the same for `change` and `x-model` | the text becomes the nearest limit | the text as typed |
| Blade without JavaScript | nothing | nothing | the text as typed: `min` and `max` are only announced |
| Svelte, Astro, HTML | nothing | nothing | a native `type="number"`: the browser refuses the submit and says why, unless the form has `novalidate` or the button `formnovalidate` |

- In the first three rows a value that the page gives outside the limits shows as it is, and is corrected as soon as the person goes through the field, also without typing.
- To let a rule or the server say what is allowed, leave `min` and `max` out and give the limits to the rule. The step buttons and the arrow keys then have no limit either.

## Stepping

Arrow up and down step by `step`; with Shift, by ten steps. The two buttons appear on hover and focus and do the
same for the pointer; they are not tab stops. A step keeps the decimals of `step` and never shows binary noise
(0.1 + 0.2 is 0.3). From an empty field the first step lands on `min`, or one step from zero without a minimum.

## Formatting

`precision` fixes the number of decimals shown. `formatter` turns the value into the text shown while the field
does not have the focus (a unit, digit grouping); `parser` turns typed text back into a number. With a formatter
and no parser, the plain number is edited and the formatted one comes back on leaving.

## Stepper look

`look="stepper"` shows a minus button, the field and a plus button in one bordered row. The buttons are always
visible and square, as tall as the field. The text is centred, and the keyboard shows the numeric pad
(`inputmode="numeric"` when `precision` is 0, `decimal` otherwise). The minus button is disabled at `min` and the
plus button at `max`; a typed value out of range is still clamped when the field is left. The default width is 144px,
and `class="w-full"` fills a 320px column at every size. `controls="false"` hides both buttons. The buttons are not
tab stops: the keyboard is unchanged (arrow up and down on the field).

## In a form

It reports change and blur to the form item through the plugin option `formField`, like `i-input`.
The message the form item shows describes the native input (`aria-describedby`).

## Sizes

The control scale: `xs` 24px, `sm` 28px, `base` 32px (default), `md` 36px, `lg` 40px. The width is 90px unless a
class on the root sets another (`class="w-full"`).

## Expressive

Under `data-motion="expressive"` the focus outline grows in from 0 over `duration-fast` (150ms) instead of appearing at once. Nothing changes without the switch.
