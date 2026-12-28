---
id: segmented
status: beta
summary: Switch between two to five options, with an indicator that slides to the chosen one.
anatomy: [root, indicator, option]
api:
  props:
    modelValue: { type: string | number | null, default: null }
    options: { type: array, default: [] }
    size: { type: string, default: base, values: [xs, sm, base, md, lg] }
    ariaLabel: { type: string, default: '' }
  slots: []
  events: [update:modelValue, change]
states: [idle, hover, focus-visible, selected, disabled]
keyboard:
  - { keys: [ArrowRight, ArrowDown], action: select and focus the next option, wraps: true }
  - { keys: [ArrowLeft, ArrowUp], action: select and focus the previous option, wraps: true }
  - { keys: [Home], action: select and focus the first option }
  - { keys: [End], action: select and focus the last option }
  - { keys: [Space, Enter], action: select the focused option }
  - { keys: [Tab], action: 'enter the group on the selected option, then leave it' }
aria:
  role: radiogroup
  item_role: radio
  attributes: [aria-checked, aria-label, aria-disabled]
motion:
  - part: indicator
    property: [translate, scale]
    duration: base
    curve: selection
    reduced: sits on the chosen option at once
  - part: option
    property: [color]
    duration: base
    curve: standard
    reduced: changes at once
footprint: { width: fixed, height: '24px xs, 28px sm (compact), 32px base (default), 36px md, 40px lg, from the --control-h tokens' }
strings: {}
depends_on: []
gate: [light, dark, 375px, keyboard, reduced-motion, axe, no-console-errors]
---

# Segmented

A single choice among a few options that are all visible. For more than five options, or for options with
long text, use a select or a radio list.

## Options

```ts
{ label: string; value: string | number; disabled?: boolean }
```

Two to five options; a development build warns outside that range. Labels do not wrap. When the group is wider
than its container it scrolls sideways inside itself, so the page never overflows; a cut side fades and the chosen
option is scrolled into view.

## Size

`size` is `xs`, `sm`, `base` (default), `md` or `lg`: 24, 28, 32, 36 and 40px, the heights of the other controls. The
height is the track padding (2px on `xs` and `sm`, 4px on the others) plus the option. An unknown size is `base`.

## Value

`v-model` holds the `value` of the chosen option. Choosing emits `update:modelValue`, then `change`, both with
the value. Values are compared as text, so option `2` and model `'2'` match (a value from the address bar or from markup is
text), and the events carry the option's own value. Choosing the option that is already chosen emits nothing. A value that matches no option shows no
indicator, and the first enabled option takes the tab stop.

## Keyboard

The group is one tab stop: Tab lands on the chosen option. Arrow keys move the choice and the focus together
and wrap around; Home and End go to the ends. Disabled options are skipped; they stay visible and are marked
`aria-disabled`.

## Indicator

The indicator is measured, not computed: it takes the offset and width of the chosen option, so labels of any
length work. It is measured again when the group changes size (a longer translation, a font that loads late, a
narrower container). The first placement has no transition.

A move animates only `translate` and `scale`: the indicator takes the new width at once, scaled back to the old one
from its left edge, and the scale plays to 1 (`moveIndicator` in core). At rest the scale is 1.

The curve is the token `--ease-selection`: standard in the calm preset, spring in the expressive one.

## Naming

Give the group a name with `ariaLabel`, or `aria-labelledby` when a visible heading names it.

## Flutter

`ISegmented(block: true)` fills the width of its parent, with the same share for every option; when a label
does not fit, the row scrolls. An option takes an `icon` before its label.

## Expressive

No change: the indicator already slides, with `ease-selection` becoming `ease-spring` under `data-motion="expressive"`.
