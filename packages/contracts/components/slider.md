---
id: slider
status: beta
summary: Handle on a rail that chooses a number between a minimum and a maximum, by pointer or keyboard.
anatomy: [root, rail, track, handle, tooltip]
api:
  props:
    modelValue: { type: number, default: 0 }
    min: { type: number, default: 0 }
    max: { type: number, default: 100 }
    step: { type: number, default: 1 }
    disabled: { type: boolean, default: false }
  slots: []
  events: [update:modelValue, change, afterChange]
states: [idle, hover, focus-visible, dragging, disabled]
keyboard:
  - { keys: [ArrowRight, ArrowUp], action: one step more }
  - { keys: [ArrowLeft, ArrowDown], action: one step less }
  - { keys: [PageUp, PageDown], action: 'a tenth of the range more or less, never less than a step' }
  - { keys: [Home, End], action: the minimum and the maximum }
aria:
  role: slider
  attributes: [aria-valuemin, aria-valuemax, aria-valuenow, aria-orientation, aria-disabled, aria-label, aria-labelledby]
motion:
  - part: handle
    property: [box-shadow]
    duration: fast
    curve: standard
    reduced: changes at once
footprint: { width: fluid, height: 16px }
strings: {}
depends_on: []
gate: [light, dark, 375px, keyboard, reduced-motion, axe, no-console-errors]
replaces:
  antd: a-slider
  props: { value: modelValue, min: min, max: max, step: step, disabled: disabled }
  events: { change: change, afterChange: afterChange }
  unsupported: [range, marks, dots, included, reverse, vertical, tooltipOpen, tooltipPlacement, tipFormatter, handleStyle, trackStyle, railStyle, defaultValue, keyboard]
---

# Slider

The ant-design `a-slider`, for one value. The handle is the slider: it takes the focus, carries `aria-valuenow` and takes
the page's `aria-label` or `aria-labelledby`.

- A press on the rail moves the handle there and starts a drag; the pointer can leave the rail while it drags.
- `update:modelValue` and `change` fire on every new value. `afterChange` fires once when the pointer is released, and on
  every key press.
- Values snap to `step`, counted from `min`. A value outside `min` and `max` is shown at the nearest end.
- A bubble with the value shows above the handle while the pointer is over the slider, it has the focus from the keyboard
  or it is dragged.
- `range`, `marks`, `dots` and vertical sliders are not supported: the codemod reports them.

## Expressive

The handle grows a little while dragged with the expressive switch; nothing changes without it.
