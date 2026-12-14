---
id: time-picker
status: beta
summary: Field that chooses a time of day with hour, minute and second columns, a 12 or 24 hour clock and steps.
anatomy: [root, input, suffix, clear, panel, column, option, footer, now, ok]
api:
  props:
    modelValue: { type: string | number | object, default: null }
    valueFormat: { type: string, default: '' }
    format: { type: string, default: HH:mm:ss }
    use12Hours: { type: boolean, default: false }
    hourStep: { type: number, default: 1 }
    minuteStep: { type: number, default: 1 }
    secondStep: { type: number, default: 1 }
    allowClear: { type: boolean, default: true }
    placeholder: { type: string, default: '' }
    disabled: { type: boolean, default: false }
    size: { type: string, default: base, values: [xs, sm, base, md, lg] }
    status: { type: string, default: '', values: ['', error, warning] }
  slots: [suffixIcon]
  events: [update:modelValue, change, openChange, ok, focus, blur]
states: [closed, open, hover, focus, disabled, error, warning]
keyboard:
  - { keys: [ArrowDown], action: 'in the field: open the panel and move into it, to the chosen day or the first enabled one' }
  - { keys: [Enter], action: 'in the field: commit the typed text, or open the panel' }
  - { keys: [Escape], action: 'close the panel, keep the value and return to the field' }
  - { keys: [Tab], action: 'close the panel and move on from the field' }
  - { keys: [ArrowUp, ArrowDown], action: 'in a column: move to the previous or next option', wraps: false }
  - { keys: [ArrowLeft, ArrowRight], action: 'move to the previous or next column' }
  - { keys: [Home, End], action: 'in a column: first and last option' }
  - { keys: [Enter, Space], action: 'choose the focused option' }
aria:
  role: combobox
  item_role: option
  attributes: [aria-expanded, aria-controls, aria-haspopup, aria-invalid, aria-label, aria-selected, aria-activedescendant, aria-orientation]
motion:
  - part: panel
    property: [opacity]
    duration: base
    curve: standard
    reduced: appears at once
footprint: { width: fluid, min_width: '144px by default; a width class on the root changes it', height: '24px xs, 28px sm, 32px base, 36px md, 40px lg' }
strings:
  ispa.timepicker.placeholder: Select time
  ispa.timepicker.clear: Clear
  ispa.timepicker.hour: Hour
  ispa.timepicker.minute: Minute
  ispa.timepicker.second: Second
  ispa.timepicker.period: AM or PM
  ispa.timepicker.now: Now
  ispa.datepicker.ok: OK
depends_on: []
gate: [light, dark, 375px, keyboard, reduced-motion, axe, no-console-errors]
replaces:
  antd: a-time-picker
  props: { value: modelValue, valueFormat: valueFormat, format: format, use12Hours: use12Hours, hourStep: hourStep, minuteStep: minuteStep, secondStep: secondStep, allowClear: allowClear, placeholder: placeholder, disabled: disabled, size: size, status: status }
  events: { change: change, openChange: openChange, ok: ok, focus: focus, blur: blur }
  slots: { suffixIcon: suffixIcon }
  values: { size: { small: xs, middle: base, large: lg } }
  unsupported: [open, defaultValue, defaultOpenValue, disabledTime, disabledHours, disabledMinutes, disabledSeconds, hideDisabledOptions, showNow, getPopupContainer, popupClassName, dropdownClassName, popupStyle, inputReadOnly, locale, bordered, clearIcon, autofocus, placement, needConfirm]
---

# Time picker

The ant-design `a-time-picker`. The columns that show come from `format`: `HH:mm` has hours and minutes, `HH:mm:ss`
adds seconds, and `use12Hours` (or an `A` or `a` token) adds an AM and PM column.

## Value

- A dayjs value comes back as dayjs, a string with `valueFormat` as a string (`'18:30'`), a `Date` as a `Date`. With no
  value, `valueFormat` set gives a string and otherwise a dayjs value of today at that time.
- A string value with no `valueFormat` is read and written with `format`.
- Choosing in a column changes the draft; **OK** commits it and closes the panel. **Now** sets the current time.
- `hourStep`, `minuteStep` and `secondStep` hide the options between the steps.

## Keyboard

The field moves into the columns with ArrowDown; ArrowLeft and ArrowRight change column and the arrows up and down move inside it.
Escape closes the panel and returns to the field.

## Expressive

The panel pops in from the field and takes the frosted surface under the opt-in switches.
