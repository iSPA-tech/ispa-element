---
id: color-input
status: beta
summary: A colour field with a native colour swatch, a hex text box, optional preset swatches and an optional contrast check against a background.
anatomy: [root, swatch, field, error, presets, preset, contrast]
api:
  props:
    modelValue: { type: string, default: '' }
    presets: { type: array, default: [] }
    contrastWith: { type: string, default: '' }
    name: { type: string, default: '' }
    disabled: { type: boolean, default: false }
    size: { type: string, default: base, values: [xs, sm, base, md, lg] }
    placeholder: { type: string, default: '#000000' }
    status: { type: string, default: '', values: ['', error] }
  slots: []
  events: [update:modelValue, change]
states: [idle, hover, focus, disabled, invalid, error]
keyboard:
  - { keys: [Enter], action: 'in the hex box: take the typed colour when it is valid, otherwise show the error' }
  - { keys: [Tab], action: 'move from the swatch to the hex box to the presets (one tab stop for the whole preset group)' }
  - { keys: [ArrowRight, ArrowDown, ArrowLeft, ArrowUp], action: 'in the presets: move to the next or previous preset and choose it' }
  - { keys: [Home, End], action: 'in the presets: choose the first or the last preset' }
  - { keys: [Space, Enter], action: 'on a preset: choose it' }
aria:
  role: radiogroup
  attributes: [aria-label, aria-checked, aria-invalid, aria-describedby, aria-live]
motion:
  - { part: field, property: [box-shadow, background-color], duration: fast, curve: standard, reduced: changes state at once }
  - { part: preset, property: [box-shadow], duration: fast, curve: standard, reduced: changes state at once }
footprint: { width: fluid, height: 'the control height of the size (24px xs, 28px sm, 32px base, 36px md, 40px lg), plus one row of 32px presets when given, plus one text line for the contrast' }
strings:
  ispa.color-input.choose: Choose a color
  ispa.color-input.hex: Hex color code
  ispa.color-input.presets: Preset colors
  ispa.color-input.invalid: 'Enter a color like #1a2b3c'
  ispa.color-input.contrast: Contrast {ratio}:1
  ispa.color-input.pass: Passes AA
  ispa.color-input.fail: Fails AA
depends_on: []
gate: [light, dark, 375px, keyboard, reduced-motion, axe, no-console-errors]
---

# Color input

For a setting that is a colour: a brand colour, a menu colour, a category colour. One value, kept as `#rrggbb`.

## Value

- `v-model` holds the colour as `#rrggbb` in lower case, or an empty string for no colour.
- The hex box reads what people type: `#ABC`, `abc` and ` #AbCdEf ` become `#aabbcc` and `#abcdef`. The text is read on blur
  and on Enter, not on each key, so a half-typed colour never flickers the value.
- Anything else keeps the last valid value, sets `aria-invalid="true"` on the box and shows "Enter a color like
  #1a2b3c" under it. The typed text stays in the box so it can be fixed. An empty box is not an error: it clears the colour.
- Vue: a form that is submitted while the box holds text that is not the value reads it first. A colour is sent; anything else
  refuses the submit and `validate()`, with the message under the box, so the old colour is never sent in its place. Blade posts
  the text as it stands, for the server to judge.
- Vue: refused text stops the submit in a hidden part of the page too, as an invalid control of the browser does. In a
  `<fieldset>` that the page disables it takes no part. A form reset puts the box back to the value that the page gives.
- `update:modelValue` and `change` fire when the swatch is picked, when a preset is picked and when the typed hex is valid.
  The native swatch also reports `update:modelValue` while the picker is dragged; `change` waits for the picker to close.
  An empty value shows a black swatch; confirming black in the picker sets `#000000`.
- `name` is the name of the hex box, so a plain form posts the value. The swatch and the presets are not posted.
- `status="error"` (or a form item in the error state) draws the box in the danger colour. The invalid message is shown
  with the status, not instead of it.

## Parts

- The swatch is a native colour input styled as a square, labelled "Choose a color". It opens the system picker.
- The hex box has `autocomplete="off"` and `spellcheck="false"`. It has no `maxlength`, which would cut a pasted ` #AbCdEf ` before it is read.
- `presets` is a list of hex colours. Each is a radio in a radio group named "Preset colors". The preset that equals the
  value shows a ring and a check mark, so the state never relies on colour alone. The check mark is black or white,
  whichever reads better on that colour. A preset that is not a hex colour is left out.
- `contrastWith` is a background colour. When it is valid and the value is valid, a line under the field gives the WCAG 2.x
  contrast ratio of the value on that background and whether it passes AA for normal text (4.5:1), for example
  "Contrast 8.88:1 · Passes AA". The line has an icon and words, so it never relies on colour alone, and it is a polite live
  region, so a screen reader hears it change. The ratio is rounded down to 2 decimals and the pass or fail is read from
  that number, so a colour just under a threshold (4.499:1) shows 4.49:1 and fails.
- Sizes follow the control heights: `xs` 24px, `sm` 28px, `base` 32px, `md` 36px, `lg` 40px. An unknown size is `base`.

## Without script (Blade)

The hex box alone posts its value. The swatch, the presets, the live contrast line and the error message are wired by Alpine
(`ispaColorInput`); the first render already shows the contrast line and the checked preset. The root raises the DOM event
`ispa-color-change` with `detail.value`, for each step while the picker is dragged; the hex box gets one native `change` when it closes.

## Expressive

Under `data-motion="expressive"` the box ring and the preset ring grow over 150ms.
