---
id: select
status: beta
summary: Field that chooses one or several options from a list, with search, tags, option groups and long lists.
anatomy: [root, selector, tag, tag-remove, tag-rest, value, placeholder, input, suffix, loading, clear, arrow, list, rows, group, option, empty]
api:
  props:
    modelValue: { type: string | number | boolean | object | array }
    options: { type: array, default: null }
    fieldNames: { type: object, default: {} }
    mode: { type: string, default: '', values: ['', multiple, tags] }
    placeholder: { type: string, default: '' }
    disabled: { type: boolean, default: false }
    allowClear: { type: boolean, default: false }
    showSearch: { type: boolean, default: false }
    filterOption: { type: boolean | function, default: true }
    optionFilterProp: { type: string, default: value }
    loading: { type: boolean, default: false }
    notFoundContent: { type: string, default: '' }
    maxTagCount: { type: number, default: null }
    labelInValue: { type: boolean, default: false }
    tokenSeparators: { type: array, default: [] }
    size: { type: string, default: base, values: [xs, sm, base, md, lg] }
    status: { type: string, default: '', values: ['', error, warning] }
  slots: [default, option, tagRender, notFoundContent]
  events: [update:modelValue, change, search, select, deselect, clear, dropdownVisibleChange, focus, blur]
states: [closed, open, hover, focus, disabled, loading, error, warning]
keyboard:
  - { keys: [ArrowDown, ArrowUp], action: 'open the list; move to the next or previous enabled option', wraps: true }
  - { keys: [Enter], action: 'open the list; choose the active option' }
  - { keys: [Space], action: 'open the list, when the field cannot be typed in' }
  - { keys: [Escape], action: close the list and keep the value }
  - { keys: [Tab], action: close the list and move on }
  - { keys: [Home, End, PageUp, PageDown], action: jump in the list }
  - { keys: [Backspace], action: 'multiple and tags: remove the last chosen value when no text is typed' }
  - { keys: [a letter], action: 'without search: jump to the option that starts with the typed letters' }
aria:
  role: combobox
  item_role: option
  attributes: [aria-expanded, aria-controls, aria-activedescendant, aria-haspopup, aria-autocomplete, aria-busy, aria-invalid, aria-selected, aria-disabled, aria-multiselectable, aria-setsize, aria-posinset, aria-label]
motion:
  - part: list
    property: [opacity]
    duration: base
    curve: standard
    reduced: appears at once
  - part: arrow
    property: [transform]
    duration: fast
    curve: standard
    reduced: turns at once
footprint: { width: fluid, min_width: '120px; full width inside a form item (no minimum there)', height: '24px xs, 28px sm, 32px base, 36px md, 40px lg; multiple grows with its tags' }
strings:
  ispa.select.empty: No data
  ispa.select.clear: Clear
  ispa.select.remove: Remove
depends_on: [select-option, select-opt-group]
gate: [light, dark, 375px, keyboard, reduced-motion, axe, no-console-errors]
replaces:
  antd: a-select
  props: { value: modelValue, options: options, fieldNames: fieldNames, mode: mode, placeholder: placeholder, allowClear: allowClear, showSearch: showSearch, disabled: disabled, filterOption: filterOption, optionFilterProp: optionFilterProp, loading: loading, notFoundContent: notFoundContent, maxTagCount: maxTagCount, labelInValue: labelInValue, tokenSeparators: tokenSeparators, size: size, status: status, name: name }
  events: { change: change, search: search, select: select, deselect: deselect, clear: clear, dropdownVisibleChange: dropdownVisibleChange }
  slots: { option: option, tagRender: tagRender, notFoundContent: notFoundContent }
  values: { size: { small: xs, middle: base, large: lg } }
  unsupported: [multiple, optionLabelProp, virtual, changeOnSelect, defaultActiveFirstOption, defaultFirstOption, open, showAction, dropdownRender, dropdownMatchSelectWidth, dropdownStyle, dropdownClassName, popupClassName, getPopupContainer, autofocus, bordered, showArrow, suffixIcon, listHeight, defaultValue]
---

# Select

Chooses from a list. `v-model` holds the chosen value; an array in `multiple` and `tags` mode.

## Options

- `options`: values, `{ label, value, disabled }`, or groups `{ label, options: [...] }`. `fieldNames` renames
  those fields (`{ label: 'name', value: 'id', options: 'children', groupLabel: 'title' }`).
- Or put `i-select-option` elements in the slot, inside `i-select-opt-group` or not. The select reads them and
  draws the rows itself, so `v-for` and `v-if` work as on any element.
- The `option` slot draws a row from the option's fields. The chosen value shows the option's own content or
  label.

## Search

`showSearch` lets the person type in the field. The list is filtered by `optionFilterProp` (the option's
`value` by default, as in ant-design-vue; `label` is the usual choice, and `children` is the text of an
`i-select-option`). `filterOption` takes a function `(input, option)` for another rule, or `false` to do no
filtering: the page then answers the `search` event with new options, for a search on the server.

Without `showSearch` the field cannot be typed in, and a letter jumps to the option that starts with it.

## Several values

`mode="multiple"` shows the chosen values as tags and keeps the list open. `mode="tags"` also takes what the
person types: Enter adds it, and each of `tokenSeparators` ends a tag while typing or pasting.
`maxTagCount` shows that many tags and counts the rest. The `tagRender` slot draws a tag
(`{ label, value, closable, onClose }`).

## Nothing to choose

With no option the list shows the string `ispa.select.empty` ("No data"), the `notFoundContent` text, or the
`notFoundContent` slot. `:not-found-content="null"` shows no list at all, as in ant-design-vue.

## Value shape

`labelInValue` makes the value `{ value, label }`, so a value that is no longer among the options still shows a
label. `change` carries the value and the option (or the options), as ant-design-vue does. Clearing a single
select emits `undefined`.

## Long lists

Above 200 options only the rows near the scroll position are in the document, so typing in a list of thousands
stays quick. The options then carry `aria-setsize` and `aria-posinset`.

## Keyboard and assistive technology

The input is the combobox: `aria-expanded`, `aria-controls` and `aria-activedescendant` point at the list and
its active option, and the focus never leaves the field. The clear button and the tag buttons are not tab stops.

## In a form

It reports change and blur to the form item through the plugin option `formField`, like `i-input`. Inside an
ant-design-vue form item it is full width, as `a-select` is there; elsewhere it is as wide as it needs, at least
120px, unless a class on the root sets a width.

## Replacing ant-design-vue

`a-select` with `a-select-option` and `a-select-opt-group`. Sizes: `small` becomes `xs`, `middle` becomes
`base`. `dropdownRender`, `optionLabelProp` and `open` have no twin.

## Expressive

Under `data-motion="expressive"` the panel fades and scales in from its anchor (`animate-pop-in`, 160ms), with its scale origin following `data-placement`, so a panel that flipped above its anchor grows from the bottom. Under `data-look="expressive"` it is a frosted surface (`bg-glass`, `backdrop-blur-md`, `inset-ring-glass-line`, `shadow-lift`). It has no exit animation: closing removes it at once, so no half-faded panel is left behind. The first eight options also fade in 15ms apart.
