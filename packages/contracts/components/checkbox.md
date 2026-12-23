---
id: checkbox
status: beta
summary: Box to tick, on its own for a yes or no, or inside a checkbox group for one of several values.
anatomy: [root, input, tick, bar, label]
api:
  props:
    modelValue: { type: boolean, default: false }
    value: { type: string | number | boolean, default: null }
    disabled: { type: boolean, default: false }
    indeterminate: { type: boolean, default: false }
    name: { type: string, default: '' }
  slots: [default]
  events: [update:modelValue, change]
states: [off, on, indeterminate, hover, focus-visible, disabled]
keyboard:
  - { keys: [Space], action: toggle }
aria:
  attributes: [aria-checked, aria-label]
motion:
  - part: input
    property: [background-color, box-shadow]
    duration: fast
    curve: standard
    reduced: changes state at once
footprint: { width: fixed, min_width: '16px box, plus the label', height: '16px box; the row is one line of text' }
strings: {}
depends_on: []
gate: [light, dark, 375px, keyboard, reduced-motion, axe, no-console-errors]
---

# Checkbox

A native checkbox with the element look. `v-model` holds `true` or `false`.

- `change` carries the native event: `$event.target.checked` is the new
  state.
- `indeterminate` shows a bar instead of a tick and is announced as mixed. It is display only: the page decides
  when some but not all is chosen, typically for a "select all" box.
- Inside an `i-checkbox-group`, give each box a `value`; the group holds the list of chosen values and the box
  ignores `v-model`.
- The slot is the label. Clicking it toggles the box. Without a label, pass `aria-label`.

`class` and `style` go to the label; every other attribute goes to the native checkbox.

## Old input in Blade

An unticked box posts nothing, so after a failed request a missing name alone does not say whether the person emptied the
control or sent another form of the page. With a `name`, and when it is not disabled, the control renders
`<input type="hidden" name="_ispa_fields[]" value="<dot name>" data-part="field-marker">` inside its label. When `old()` has no key for the
control, it is empty only if `old('_ispa_fields')` holds its dot name; otherwise it keeps the value the page gave. An
`x-ispa::form` with method GET takes these inputs out, so they are not in the address. The server can ignore the field. A page
without a failed request renders as before apart from this input.

## Expressive

Under `data-motion="expressive"` the check mark draws in (`animate-draw`, 180ms, `stroke-dashoffset`). Nothing changes without the switch.
