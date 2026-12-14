---
id: input
status: beta
summary: Single-line text field with an optional clear button, character count, password toggle, search button, and text attached before or after it.
anatomy: [root, addon-before, field, prefix, input, clear, count, suffix, visibility, addon-after, search]
api:
  props:
    modelValue: { type: string | number, default: null }
    defaultValue: { type: string | number, default: null }
    type: { type: string, default: text, values: [text, password, search, email, url, tel, number] }
    size: { type: string, default: base, values: [xs, sm, base, md, lg] }
    placeholder: { type: string, default: '' }
    disabled: { type: boolean, default: false }
    readonly: { type: boolean, default: false }
    maxlength: { type: number | string, default: null }
    allowClear: { type: boolean, default: false }
    showCount: { type: boolean, default: false }
    visibilityToggle: { type: boolean, default: true }
    addonBefore: { type: string, default: '' }
    addonAfter: { type: string, default: '' }
    status: { type: string, default: '', values: ['', error, warning] }
  slots: [prefix, suffix, addonBefore, addonAfter]
  events: [update:modelValue, change, input, pressEnter, search, focus, blur]
states: [idle, hover, focus, disabled, readonly, error, warning]
keyboard:
  - { keys: [Enter], action: 'emit pressEnter; a search field also emits search with its text' }
  - { keys: [Tab], action: 'move to the next field: the clear, show-password and search buttons are not tab stops' }
aria:
  attributes: [aria-invalid, aria-label, aria-pressed]
motion:
  - part: field
    property: [box-shadow, background-color]
    duration: fast
    curve: standard
    reduced: changes state at once
footprint: { width: fluid, height: '24px xs, 28px sm, 32px base, 36px md, 40px lg' }
strings:
  ispa.input.clear: Clear
  ispa.input.show_password: Show password
  ispa.input.search: Search
depends_on: []
gate: [light, dark, 375px, keyboard, reduced-motion, axe, no-console-errors]
replaces:
  antd: a-input
  props: { value: modelValue, defaultValue: defaultValue, placeholder: placeholder, maxlength: maxlength, disabled: disabled, readonly: readonly, allowClear: allowClear, type: type, size: size, showCount: showCount, addonBefore: addonBefore, addonAfter: addonAfter, status: status, showPassword: visibilityToggle, autocomplete: autocomplete, inputmode: inputmode, spellcheck: spellcheck, min: min, max: max, name: name }
  events: { change: change, pressEnter: pressEnter, input: input }
  slots: { prefix: prefix, suffix: suffix, addonBefore: addonBefore, addonAfter: addonAfter }
  values: { size: { small: xs, middle: base, large: lg } }
  unsupported: [required, autofocus, loading, step, bordered, prepend, append, focusout, active, keyup]
also_replaces:
  - antd: a-input-password
    props: { value: modelValue, placeholder: placeholder, maxlength: maxlength, disabled: disabled, readonly: readonly, size: size, status: status, visibilityToggle: visibilityToggle, autocomplete: autocomplete, spellcheck: spellcheck, name: name, allowClear: allowClear }
    events: { change: change, pressEnter: pressEnter }
    slots: { prefix: prefix }
    values: { size: { small: xs, middle: base, large: lg } }
    adds: { type: password }
    unsupported: [type, iconRender, bordered]
  - antd: a-input-search
    props: { value: modelValue, placeholder: placeholder, maxlength: maxlength, disabled: disabled, allowClear: allowClear, size: size, status: status }
    events: { search: search, change: change, pressEnter: pressEnter }
    slots: { prefix: prefix, suffix: suffix }
    values: { size: { small: xs, middle: base, large: lg } }
    adds: { type: search }
    unsupported: [enterButton, loading, bordered]
---

# Input

A text field for one line. `v-model` holds its text.

## Value and events

- `update:modelValue` carries the text.
- `change` and `input` carry the native event, on every keystroke, as ant-design-vue's input does: a page that
  reads `$event.target.value` keeps working.
- While an input method composes (Vietnamese Telex, pinyin), nothing is emitted until the composition ends.
- `pressEnter` carries the keyboard event. With `type="search"`, Enter, the search button and the clear button
  also emit `search` with the text.
- `defaultValue` is the starting text when no value is bound.

## Parts

- `allowClear`: a button that empties the field, shown while it has a value and can be edited.
- `showCount`: the number of characters, as a person counts them (an emoji is one), and the limit with
  `maxlength`.
- `type="password"`: a button shows and hides the password and keeps the caret where it was.
  `visibilityToggle="false"` leaves it out.
- `type="search"`: a search button closes the field.
- `prefix` and `suffix` slots sit inside the field. `addonBefore` and `addonAfter` (text or slot) are attached
  outside it.

The three buttons are not tab stops: Tab goes from field to field, which is what people filling a form expect.

## In a form

The field tells the form item around it about every change and blur, through the plugin option `formField`.
With ant-design-vue forms, pass `Form.useInjectFormItemContext`; the item's rules then run as they do for
ant-design inputs, and its error state colours the field. `status` (`error` or `warning`) sets the state by hand
and wins over the form item.

## Attributes

`class` and `style` go to the root. Everything else goes to the native input: `autocomplete`, `inputmode`,
`name`, `aria-*`, `data-*`, and listeners such as `@keydown`.

## Sizes

One scale for every control: `xs` 24px, `sm` 28px, `base` 32px (default), `md` 36px, `lg` 40px. A `base` input is
as tall as a `base` button. An unknown size renders as `base`.

## Replacing ant-design-vue

`a-input`, `a-input-password` (becomes `type="password"`) and `a-input-search` (becomes `type="search"`).
Sizes: `small` becomes `xs`, `middle` becomes `base`, `large` stays `lg`. `enterButton` and `loading` on the
search input have no twin.

## Expressive

Under `data-motion="expressive"` the focus outline grows in from 0 over `duration-fast` (150ms) instead of appearing at once. Nothing changes without the switch.
