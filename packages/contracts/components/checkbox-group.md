---
id: checkbox-group
status: beta
summary: Set of checkboxes that holds the list of chosen values.
anatomy: [root, checkbox, chip, max-text]
api:
  props:
    modelValue: { type: array, default: [] }
    options: { type: array, default: [] }
    disabled: { type: boolean, default: false }
    name: { type: string, default: '' }
    look: { type: string, default: default, values: [default, chip] }
    max: { type: number, default: 0 }
  slots: [default]
  events: [update:modelValue, change]
states: [idle, disabled]
keyboard:
  - { keys: [Tab], action: move from box to box }
  - { keys: [Space], action: toggle the focused box }
aria:
  role: group
  attributes: [aria-label, aria-labelledby]
motion: []
footprint: { width: fluid }
strings:
  ispa.checkbox-group.max: You can choose up to {max}
depends_on: [checkbox]
gate: [light, dark, 375px, keyboard, reduced-motion, axe, no-console-errors]
---

# Checkbox group

`v-model` holds an array of the chosen values, in the order they were chosen.

- `options`: values, or `{ label, value, disabled }`. A bare value is its own label.
- Or put `i-checkbox` elements with a `value` in the slot, for your own layout.
- `look="chip"` draws each option as a pill: a chosen pill fills with the primary colour and shows a tick. The native
  checkbox stays in the page, hidden from the eye only, so labels, forms and the keyboard work as for plain boxes.
  Boxes put in the slot take the look too.
- `max` is the most boxes that can be chosen. Once that many are chosen the unchecked ones are disabled, and a
  polite live text under the group says why. The text row is reserved from the start, so nothing moves when it
  fills. `0` (default) means no limit. It works with both looks.
- `change` carries the new array.
- `disabled` disables every box.

Name the group with `aria-label` or `aria-labelledby`; inside a form item its label is the name.

In Blade, boxes in the slot take the group's `name` as `name[]`, its look and its `modelValue`, also when the group has no
`modelValue`: then each box shows its own.

## Old input in Blade

An unticked box posts nothing, so after a failed request a missing name alone does not say whether the person emptied the
control or sent another form of the page. With a `name`, and when it is not disabled, the control renders
`<input type="hidden" name="_ispa_fields[]" value="<dot name>" data-part="field-marker">`, one for the whole group. When `old()` has no key for the
control, it is empty only if `old('_ispa_fields')` holds its dot name; otherwise it keeps the value the page gave. An
`x-ispa::form` with method GET takes these inputs out, so they are not in the address. The server can ignore the field. A page
without a failed request renders as before apart from this input.
