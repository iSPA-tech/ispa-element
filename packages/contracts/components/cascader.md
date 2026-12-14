---
id: cascader
status: beta
summary: Field that chooses a path through a tree of options, one column per level, with search and several paths at once.
anatomy: [root, value, input, tag, tag-remove, suffix, clear, arrow, panel, column, item, checkbox, chevron, empty]
api:
  props:
    modelValue: { type: array, default: null }
    options: { type: array, default: [] }
    fieldNames: { type: object, default: {} }
    changeOnSelect: { type: boolean, default: false }
    multiple: { type: boolean, default: false }
    showSearch: { type: boolean | object, default: false }
    allowClear: { type: boolean, default: true }
    placeholder: { type: string, default: '' }
    disabled: { type: boolean, default: false }
    notFoundContent: { type: string, default: '' }
    size: { type: string, default: base, values: [xs, sm, base, md, lg] }
    status: { type: string, default: '', values: ['', error, warning] }
  slots: []
  events: [update:modelValue, change, search, dropdownVisibleChange, focus, blur]
states: [closed, open, hover, focus, disabled, error, warning, searching]
keyboard:
  - { keys: [ArrowDown, ArrowUp], action: 'open the menu; move to the next or previous enabled option in the column', wraps: false }
  - { keys: [ArrowRight], action: open the branch and move into its column }
  - { keys: [ArrowLeft], action: go back to the parent column }
  - { keys: [Home, End], action: 'first and last enabled option of the column' }
  - { keys: [Enter], action: 'open the menu; choose the highlighted option (a branch opens, a leaf chooses and closes; with changeOnSelect a branch is chosen too; with multiple it is checked)' }
  - { keys: [Space], action: 'same as Enter when the field cannot be typed in' }
  - { keys: [Escape], action: close the menu and keep the value }
  - { keys: [Tab], action: close the menu and move on }
  - { keys: [Backspace], action: 'multiple: remove the last chosen path when no text is typed' }
aria:
  role: combobox
  item_role: treeitem
  attributes: [aria-expanded, aria-controls, aria-haspopup, aria-activedescendant, aria-autocomplete, aria-invalid, aria-label, aria-level, aria-selected, aria-checked, aria-disabled, aria-multiselectable]
motion:
  - part: panel
    property: [opacity]
    duration: base
    curve: standard
    reduced: appears at once
  - part: arrow
    property: [transform]
    duration: fast
    curve: standard
    reduced: turns at once
footprint: { width: fluid, min_width: '160px; full width inside a form item', height: '24px xs, 28px sm, 32px base, 36px md, 40px lg; multiple grows with its tags' }
strings:
  ispa.cascader.empty: No data
  ispa.cascader.clear: Clear
  ispa.cascader.remove: Remove
depends_on: []
gate: [light, dark, 375px, keyboard, reduced-motion, axe, no-console-errors]
replaces:
  antd: a-cascader
  props: { value: modelValue, options: options, fieldNames: fieldNames, changeOnSelect: changeOnSelect, multiple: multiple, showSearch: showSearch, allowClear: allowClear, placeholder: placeholder, disabled: disabled, notFoundContent: notFoundContent, size: size, status: status }
  events: { change: change, search: search, dropdownVisibleChange: dropdownVisibleChange }
  values: { size: { small: xs, middle: base, large: lg } }
  unsupported: [filterOption, loadData, displayRender, expandTrigger, maxTagCount, showCheckedStrategy, open, getPopupContainer, popupClassName, dropdownClassName, defaultValue, suffixIcon, bordered, autofocus, expandIcon, dropdownMatchSelectWidth, placement]
---

# Cascader

The ant-design `a-cascader`. `v-model` holds a path of values (`[2, 22]`); with `multiple`, an array of paths.

## Options

- `options`: `{ label, value, disabled, children }`. `fieldNames` renames the fields (`{ label: 'name', value: 'id', children: 'kids' }`).
- `change(value, selectedOptions)` reports the options as the page wrote them, one per level of each path.
- The field shows the chosen path with ` / ` between the labels.

## Choosing

- One column per open level. A click on a branch opens it; a click on a leaf chooses the path and closes the menu.
- `changeOnSelect` makes a branch a choice as well: clicking it chooses it and opens its column, and the menu stays open until a leaf is chosen.
- A disabled option cannot be chosen or opened.
- `multiple`: each row has a checkbox. Checking a branch checks every enabled leaf under it. A branch whose leaves are all
  checked is reported as the branch itself (`[2]`), as in ant-design; unchecking one leaf of it reports the others. The
  chosen paths show as tags.
- Clearing empties the value (`undefined`, `[]` with `multiple`) and emits `change` with no options.

## Search

With `showSearch` typing lists the paths whose labels contain the text (`Đà Nẵng / Hải Châu`), ignoring case. Enter chooses the
highlighted path. `showSearch` can be `{ filter(inputValue, path) }`; the path is an array of the options. With
`changeOnSelect`, branches are listed as well. No match shows `notFoundContent`.

## Expressive

The menu pops in from the field and takes the frosted surface under the opt-in switches, as the select does.
