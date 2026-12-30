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
emits `update:modelValue` too, and a listener there would run when the page opens. Listen to `@toggle` rather than `@change`.

## In a form

Inside a form item a toggle reports a change and leaving the switch reports a blur, so the item runs its rules. The normalisation on
mount reports nothing.

In Blade, `name` makes the switch a form field: a hidden input posts `valueOn` or `valueOff` in both states (`true` and `false` post as
`1` and `0`), Alpine keeps it in step, `old()` refills it, and the button carries `aria-invalid` and the id of the message. It always
posts, so it needs no `_ispa_fields[]` marker; a disabled switch posts nothing. With a `name` the value is compared with `valueOn`
as text, so the `1` of a database column is on. Without a `name` it posts nothing and compares with the type, as in Vue.

## Text

- `textOn` and `textOff` show the state after the switch. With only `textOn`, it shows in both states.
  Clicking this text toggles the switch.
- `title` and `desc` are a heading and a line of help before the switch; the row then stretches to full width.
  `float="right"` lets the text take the free space, which pushes the switch to the far edge.

## Name

The switch is named by `title` and the state text; without a `title`, by the label of its form item and the state text. `desc` describes it. With none of them, pass `aria-label`:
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

`loading` shows a small ring on the knob, sets `aria-busy` and `aria-disabled`, and the switch cannot be toggled until it ends, also not by a reset of its form. It keeps the focus: it does not carry the `disabled` attribute.

## Expressive

No change: the knob already springs through `ease-selection`, which `data-motion="expressive"` sets to `ease-spring`.
