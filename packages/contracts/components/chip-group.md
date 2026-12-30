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
footprint: { width: fluid, height: 'one row of chips at the control height (32px base, 28px sm); 44px and 36px on a touch screen, where sm keeps a 44px hit area; more rows when wrap is on' }
strings: {}
depends_on: []
gate: [light, dark, 375px, keyboard, reduced-motion, axe, no-console-errors]
---

# Chip group

For a filter bar or a short pick-list: categories, tags, a type of place, a time of day.

- `options` is a list of `{ value, label, count?, disabled? }`. `count` is shown after the label in muted text, as `(12)`.
- `multiple` off (default): radios, one value; `v-model` is that value. There is no "none" state: add an "All" option
  when the page needs one. `multiple` on: checkboxes; `v-model` is an array, in the order of `options`.
  Vue, React, React Native and Flutter keep a value that has no option (not loaded yet) first in the list, and with a `name` a native form in Vue and React posts it.
  A key that the server has deleted never gets an option, and the person cannot take it away. When the server refuses such keys, drop them when everything is loaded:
  `value = value.filter((v) => options.some((o) => o.value === v))`.
- `name` is the form field name. In `multiple` mode the inputs are named `name[]`, so a GET form sends
  `type[]=a&type[]=b` and a single group sends one value. This works with script off.
- `label` is required and names the group. It is a visible `legend` unless `hideLabel` is on, then it is for screen
  readers only.
- A chosen chip shows a check mark before its label, so the state does not rely on colour alone.
- `size`: `base` (32px high, the control height; 44px on a touch screen) or `sm` (28px; 36px on a touch screen, with the hit area padded to 44px).
- `wrap` off puts the chips on one row that scrolls sideways with scroll snap; use it for a category bar on a phone.
- Flutter: that one row brings the chosen value into view, at first and when it changes. `clipBehavior: Clip.none` lets the row go on over
  the padding of the page, up to the edge of the screen.
- `autoSubmit` submits the closest form on every change (`requestSubmit()`). It needs script.
- Required: in both modes the group has no `required` prop, and neither the group nor its chips gets `aria-required`, also inside a required
  form item. ARIA does not allow it on `group`, and on one chip it would say that this chip must be ticked. A page that has to
  tell assistive technology writes it in the words of `label`.
- Vue emits `update:modelValue`, then `change`, with the new value. Blade raises the native `change` event from the
  inputs; it bubbles to the group.
- Blade takes `value` (a value, or a list in `multiple` mode) and refills from `old()` after a failed request.

## Old input in Blade

An unticked box posts nothing, so after a failed request a missing name alone does not say whether the person emptied the
control or sent another form of the page. With a `name`, and when it is not disabled, the control leaves an HTML comment (one for the whole group), and
an `x-ispa::form` that posts turns it into a hidden `_ispa_fields[]` input with the dot name. When `old()` has no key for the
control, it is empty only if `old('_ispa_fields')` holds its dot name; otherwise it keeps the value the page gave. The server
can ignore the field. A GET form and a `<form>` the page writes itself send nothing extra; after such a form failed, any old
input means the control was in it.

## Expressive

No expressive layer: the calm look is the only look. The colour change of a chip is the whole motion.
