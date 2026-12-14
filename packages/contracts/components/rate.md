---
id: rate
status: beta
summary: Row of stars that shows a score, or lets a person give one, in whole or half steps.
anatomy: [root, star, half]
api:
  props:
    modelValue: { type: number, default: 0 }
    count: { type: number, default: 5 }
    allowHalf: { type: boolean, default: false }
    allowClear: { type: boolean, default: true }
    disabled: { type: boolean, default: false }
  slots: []
  events: [update:modelValue, change, hoverChange]
states: [idle, hover, focus-visible, disabled]
keyboard:
  - { keys: [ArrowRight, ArrowUp], action: 'one star more, half a star with allowHalf' }
  - { keys: [ArrowLeft, ArrowDown], action: 'one star less, half a star with allowHalf' }
  - { keys: [Home, End], action: 'no stars, all stars' }
aria:
  role: slider
  attributes: [aria-valuemin, aria-valuemax, aria-valuenow, aria-valuetext, aria-labelledby, aria-label, aria-readonly]
motion:
  - part: star
    property: [transform, color]
    duration: fast
    curve: standard
    reduced: changes at once
footprint: { width: fixed, height: 1em, min_width: 'count x 1em plus 8px between stars' }
strings:
  ispa.rate.value: '{value} of {count} stars'
depends_on: []
gate: [light, dark, 375px, keyboard, reduced-motion, axe, no-console-errors]
replaces:
  antd: a-rate
  props: { value: modelValue, count: count, allowHalf: allowHalf, allowClear: allowClear, disabled: disabled }
  events: { change: change, hoverChange: hoverChange }
  unsupported: [character, tooltips, defaultValue, autofocus, direction]
---

# Rate

The ant-design `a-rate`. The stars are as large as the text around them (`class="text-base"` sets the size, as with
ant-design), 8px apart.

- `v-model` holds the score. With `allowHalf` a star can be half chosen (pointer on its left half, or the arrow keys).
- Choosing the score that is already set clears it to 0 when `allowClear` is true.
- The pointer previews the score under it and emits `hoverChange` (the previewed score, or `undefined` when it leaves).
- A person who rates is a slider: arrow keys change it by a step. `disabled` shows the score only: it is an image
  labelled "3.5 of 5 stars" and takes no focus.

## Expressive

Stars grow a little under the pointer with the expressive switch; nothing changes without it.
