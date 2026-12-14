---
id: switch
status: beta
summary: On/off control with a sliding knob, optional state text, and an optional title and description beside it.
anatomy: [root, text, title, desc, control, track, knob, icon, label]
api:
  props:
    modelValue: { type: boolean | string | number | null, default: null }
    valueOn: { type: boolean | string | number, default: true }
    valueOff: { type: boolean | string | number, default: false }
    textOn: { type: string, default: '' }
    textOff: { type: string, default: '' }
    title: { type: string, default: '' }
    desc: { type: string, default: '' }
    size: { type: string, default: default, values: [small, default, big] }
    disabled: { type: boolean, default: false }
    loading: { type: boolean, default: false }
    colorOn: { type: string, default: success, values: [default, secondary, primary, success, warning, danger, info] }
    colorOff: { type: string, default: default, values: [default, secondary, primary, success, warning, danger, info] }
    showIcon: { type: boolean, default: false }
    iconOn: { type: string, default: '' }
    iconOff: { type: string, default: '' }
    float: { type: string, default: left, values: [left, right] }
  slots: []
  events: [update:modelValue, change, toggle]
states: [off, on, hover, focus-visible, disabled]
keyboard:
  - { keys: [Space, Enter], action: toggle }
aria:
  role: switch
  attributes: [aria-checked, aria-labelledby, aria-describedby, aria-label]
motion:
  - part: knob
    property: [translate]
    duration: base
    curve: spring
    reduced: jumps to the other side
  - part: track
    property: [background-color]
    duration: base
    curve: standard
    reduced: changes at once
  - part: icon
    property: [opacity]
    duration: base
    curve: standard
    reduced: changes at once
footprint: { width: fixed, min_width: '40px small, 44px default, 48px big', height: '20px small, 24px default, 28px big' }
strings: {}
depends_on: []
gate: [light, dark, 375px, keyboard, reduced-motion, axe, no-console-errors]
replaces:
  antd: a-switch
  props: { checked: modelValue, checkedValue: valueOn, unCheckedValue: valueOff, checkedChildren: textOn, unCheckedChildren: textOff, disabled: disabled, loading: loading, size: size, showIcon: showIcon }
  events: { change: toggle }
  unsupported: [placeholder, name, autofocus, checkedIcon, unCheckedIcon]
---

# Switch

A native `button` with `role="switch"`, so Space and Enter toggle it and it is skipped when disabled.

## Value

`v-model` holds `valueOn` or `valueOff` (default `true` and `false`). The switch is on when the value equals
`valueOn`.

On mount, a value that is neither of the two is normalised: the switch emits `update:modelValue` with `valueOff`
once. Pages rely on this to turn `null` or an unexpected value into a clean "off".

Toggling emits `update:modelValue` with the new value, then `change` with the event and the new value, then
`toggle` with the new value and the event.

Run a side effect (a save, a request) from `toggle`, not from `update:modelValue`: the normalisation on mount
emits `update:modelValue` too, and a listener there would run when the page opens. An ant-design-vue
`@change` listener becomes `@toggle`: same moment, same argument order.

## Text

- `textOn` and `textOff` show the state after the switch. With only `textOn`, it shows in both states.
  Clicking this text toggles the switch.
- `title` and `desc` are a heading and a line of help before the switch; the row then stretches to full width.
  `float="right"` lets the text take the free space, which pushes the switch to the far edge.

## Name

The switch is named by `title` and the state text. `desc` describes it. With none of them, pass `aria-label`:
`aria-*` attributes go to the button, every other attribute to the root.

## Colours

`colorOn` and `colorOff` take a tone: `default` and `secondary` are neutral (secondary is darker); `primary`,
`success`, `warning`, `danger` and `info` use their token. An unknown tone renders as the prop's default.

## Icon

`showIcon` puts a check or a cross on the knob. `iconOn` and `iconOff` take a font-icon class instead of the
drawing; they are kept for 0.x pages and are deprecated.

## Sizes

`small` is a slim track with the knob overlapping it. `default` and `big` hold the knob inside the track.

## Replacing 0.x

- `aria-pressed="false"` (fixed, wrong) became `role="switch"` with a live `aria-checked`.
- The state text is readable in both states; 0.x coloured it with the track colour, which was near-invisible
  when off.
- Colours come from tokens. `violet` and `pink` are gone; no page used them.
- A `valueOn` of `0` or `''` now works; 0.x treated a falsy `valueOn` as `true`.

## Loading

`loading` shows a small ring on the knob, sets `aria-busy`, and the switch cannot be toggled until it ends.

## Coming from ant-design

`a-switch` pages keep their props: `checked` is `modelValue`, `checkedValue` and `unCheckedValue` are `valueOn`
and `valueOff`. Two things differ and are worth a look after a rewrite:

- `checkedChildren` and `unCheckedChildren` become `textOn` and `textOff`. Ant-design draws that text inside
  the track; here it is a label after the switch, so the control is wider.
- ant-design's `change` gives the new value first. It becomes `update:modelValue`, which does the same. The
  element's own `change` event gives the click event first, then the value.

## Expressive

No change: the knob already springs through `ease-selection`, which `data-motion="expressive"` sets to `ease-spring`.
