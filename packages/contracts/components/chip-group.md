---
id: chip-group
status: beta
summary: A set of pills to pick one value or several, such as a category filter, made of native radios or checkboxes so a plain form works without script.
anatomy: [root, legend, list, chip, tick, label, count]
api:
  props:
    modelValue: { type: string | number | array, default: null }
    options: { type: array, default: [] }
    multiple: { type: boolean, default: false }
    name: { type: string, default: '' }
    label: { type: string }
    hideLabel: { type: boolean, default: false }
    size: { type: string, default: base, values: [sm, base] }
    wrap: { type: boolean, default: true }
    autoSubmit: { type: boolean, default: false }
  slots: []
  events: [update:modelValue, change]
states: [idle, checked, hover, focus-visible, disabled]
keyboard:
  - { keys: [Tab], action: 'multiple: move from chip to chip; single: enter and leave the group' }
  - { keys: [Space], action: 'multiple: toggle the focused chip' }
  - { keys: [ArrowDown, ArrowRight, ArrowUp, ArrowLeft], action: 'single: move to the next or previous chip and choose it (native radios)' }
aria:
  role: group
  attributes: [aria-label]
motion:
  - { part: chip, property: [background-color, border-color], duration: 150ms, curve: --ease-standard, reduced: changes at once }
footprint: { width: fluid, height: 'one row of 44px chips (36px at sm, with a 44px hit area); more rows when wrap is on' }
strings: {}
depends_on: []
gate: [light, dark, 375px, keyboard, reduced-motion, axe, no-console-errors]
---

# Chip group

Inspired by Lucian UX/UI Prompt #019 and #242 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#019

For a filter bar or a short pick-list: categories, tags, a type of place, a time of day.

- `options` is a list of `{ value, label, count?, disabled? }`. `count` is shown after the label in muted text, as `(12)`.
- `multiple` off (default): radios, one value; `v-model` is that value. There is no "none" state: add an "All" option
  when the page needs one. `multiple` on: checkboxes; `v-model` is an array, in the order of `options`.
- `name` is the form field name. In `multiple` mode the inputs are named `name[]`, so a GET form sends
  `type[]=a&type[]=b` and a single group sends one value. This works with script off.
- `label` is required and names the group. It is a visible `legend` unless `hideLabel` is on, then it is for screen
  readers only.
- A chosen chip shows a check mark before its label, so the state does not rely on colour alone.
- `size`: `base` (44px high) or `sm` (36px high, with the hit area padded to 44px).
- `wrap` off puts the chips on one row that scrolls sideways with scroll snap; use it for a category bar on a phone.
- `autoSubmit` submits the closest form on every change (`requestSubmit()`). It needs script.
- Vue emits `update:modelValue`, then `change`, with the new value. Blade raises the native `change` event from the
  inputs; it bubbles to the group.
- Blade takes `value` (a value, or a list in `multiple` mode) and refills from `old()` after a failed request.

## Old input in Blade

An unticked box posts nothing, so after a failed request a missing name alone does not say whether the person emptied the
control or sent another form of the page. With a `name`, and when it is not disabled, the control renders
`<input type="hidden" name="_ispa_fields[]" value="<dot name>" data-part="field-marker">`, one for the whole group. When `old()` has no key for the
control, it is empty only if `old('_ispa_fields')` holds its dot name; otherwise it keeps the value the page gave. An
`x-ispa::form` with method GET takes these inputs out, so they are not in the address. The server can ignore the field. A page
without a failed request renders as before apart from this input.

## Expressive

No expressive layer: the calm look is the only look. The colour change of a chip is the whole motion.
