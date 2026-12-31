---
id: auto-complete
status: beta
summary: Text field that suggests values while the person types; any text is allowed.
anatomy: [root, field, input, clear, list, option]
api:
  props:
    modelValue: { type: string | number, default: '' }
    options: { type: array, default: [] }
    placeholder: { type: string, default: '' }
    disabled: { type: boolean, default: false }
    allowClear: { type: boolean, default: false }
    filterOption: { type: boolean | function, default: true }
    optionsFor: { type: string, default: null }
    size: { type: string, default: base, values: [xs, sm, base, md, lg] }
    status: { type: string, default: '', values: ['', error, warning] }
  slots: []
  events: [update:modelValue, change, search, select, clear, dropdownVisibleChange, focus, blur]
states: [closed, open, hover, focus, disabled, error, warning]
keyboard:
  - { keys: [ArrowDown, ArrowUp], action: 'open the suggestions; move to the next or previous one', wraps: true }
  - { keys: [Enter], action: 'put the active suggestion in the field, without submitting the form; with none active or the list closed, Enter is left to the form' }
  - { keys: [Escape], action: close the suggestions and keep the text }
  - { keys: [Tab], action: close the suggestions and move on }
aria:
  role: combobox
  item_role: option
  attributes: [aria-expanded, aria-controls, aria-activedescendant, aria-autocomplete, aria-haspopup, aria-invalid, aria-describedby, aria-selected, aria-label]
motion:
  - part: list
    property: [opacity]
    duration: base
    curve: standard
    reduced: appears at once
footprint: { width: fluid, height: '24px xs, 28px sm, 32px base, 36px md, 40px lg' }
strings:
  ispa.select.clear: Clear
depends_on: []
gate: [light, dark, 375px, keyboard, reduced-motion, axe, no-console-errors]
---

# Auto-complete

A text field with suggestions. `v-model` holds the text: the person may choose a suggestion or type anything.

- `options`: strings, or `{ value, label }`. Choosing one puts its `value` in the field and emits `select`.
  The values must be unique.
- `filterOption`: `true` (default) keeps the suggestions that contain the typed text; a function
  `(input, option)` decides; `false` shows them as given, for suggestions that come from the server on `search`.
- `optionsFor`: with `filterOption` false, the text that `options` answer, as in the [select](select.md#a-search-on-a-server). While another
  text is typed the suggestions are disabled. With or without it, typing leaves no suggestion active, so Enter sends the text to the form.
- While an input method composes (Vietnamese Telex, pinyin) the text filters the suggestions, and its keys take none. `search` carries the text
  when the composition ends or has paused for 400 ms, once for each text, as in the [select](select.md#text-of-an-input-method). `update:modelValue`
  and `change` carry each step, so the value is always the text that is shown, and a submit in the middle of a word sends it.
- The list shows only while there is something to suggest.
- `allowClear` adds a button that empties the field; it is not a tab stop.

Home, End and the page keys move the caret, as in any text field: only the arrows and Enter drive the list.

It reports change and blur to the form item through the plugin option `formField`, like `i-input`.
The message the form item shows describes the native input (`aria-describedby`).

## Expressive

Under `data-motion="expressive"` the panel fades and scales in from its anchor (`animate-pop-in`, 160ms), with its scale origin following `data-placement`, so a panel that flipped above its anchor grows from the bottom. Under `data-look="expressive"` it is a frosted surface (`bg-glass`, `backdrop-blur-md`, `inset-ring-glass-line`, `shadow-lift`). It has no exit animation: closing removes it at once, so no half-faded panel is left behind. The first eight options also fade in 15ms apart.
