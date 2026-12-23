---
id: otp-input
status: beta
summary: One field for a verification code, drawn as separate boxes, that accepts typing, pasting and autofill.
anatomy: [root, input, cell]
api:
  props:
    modelValue: { type: string, default: '' }
    length: { type: number, default: 6 }
    kind: { type: string, default: numeric, values: [numeric, alphanumeric] }
    masked: { type: boolean, default: false }
    disabled: { type: boolean, default: false }
    invalid: { type: boolean, default: false }
    autofocus: { type: boolean, default: false }
    name: { type: string, default: '' }
    label: { type: string, default: '' }
  slots: []
  events: [update:modelValue, complete]
states: [default, focus, filled, masked, invalid, disabled]
keyboard:
  - { keys: ['0-9', A-Z], action: type the next character }
  - { keys: [Backspace], action: remove the last character }
  - { keys: ['Ctrl+V', 'Cmd+V'], action: 'paste a whole code; spaces and dashes are dropped' }
aria:
  role: textbox
  attributes: [aria-label, aria-invalid]
motion:
  - { part: cell, property: [box-shadow], duration: fast, curve: --ease-smooth, reduced: 0ms }
footprint: { width: fixed, min_width: '6 cells of 40px with 8px gaps: 288px at 320px wide', height: 44px }
strings:
  ispa.otp-input.label: Verification code
depends_on: []
gate: [light, dark, 375px, keyboard, reduced-motion, axe, no-console-errors]
---

# OTP input

One real text field, drawn as separate boxes. Typing, pasting, autofill from a text message, Backspace and the
screen reader all work on that single field; the boxes are decoration behind it.

- `length` is the number of characters (default 6). `kind` is `numeric` (digits only, the number keyboard on a phone)
  or `alphanumeric` (letters and digits, upper-cased).
- Whatever arrives is cleaned: spaces, dashes and characters the field does not accept are dropped and the rest is
  cut to `length`. So "12 34-56" pasted into a 6-digit field gives `123456`.
- The field has `autocomplete="one-time-code"`, so a phone offers the code it just received.
- `complete` fires once when the code reaches `length`, and again only after the value has changed and been
  completed again, by the person or by the page: a page that clears the code after a failed check gets `complete` for the same code again.
  In Blade, a page that sets the field's value from its own script dispatches an `input` event on it.
- `masked` shows a dot in each box; the field's value is still the real code.
- `name` posts the whole code with a form; `invalid` marks the field and its boxes; `disabled` locks it; `label` names
  the field for a screen reader (default "Verification code").
- The box that takes the next character shows the focus ring. Clicking anywhere in the row focuses the field with the
  caret at the end.
- Six boxes fit in 320px: the boxes are 44px and shrink to 40px under 360px.

## Expressive

Under `data-motion="expressive"` the focus ring of the active box grows over 150ms.
