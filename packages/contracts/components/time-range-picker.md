---
id: time-range-picker
status: beta
summary: Pair of fields that choose a start time and an end time of day, with the columns of the time picker.
anatomy: [root, input, separator, suffix, clear, panel, column, option, footer, ok]
api:
  props:
    modelValue: { type: array, default: null }
    valueFormat: { type: string, default: '' }
    format: { type: string, default: HH:mm:ss }
    use12Hours: { type: boolean, default: false }
    hourStep: { type: number, default: 1 }
    minuteStep: { type: number, default: 1 }
    secondStep: { type: number, default: 1 }
    allowClear: { type: boolean, default: true }
    placeholder: { type: array, default: [] }
    separator: { type: string, default: '' }
    disabled: { type: boolean | array, default: false }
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
  - { keys: [Enter, Space], action: 'choose the focused option' }
aria:
  role: combobox
  item_role: option
  attributes: [aria-expanded, aria-controls, aria-haspopup, aria-invalid, aria-label, aria-selected]
motion:
  - part: panel
    property: [opacity]
    duration: base
    curve: standard
    reduced: appears at once
footprint: { width: fluid, min_width: '240px by default; a width class on the root changes it', height: '24px xs, 28px sm, 32px base, 36px md, 40px lg' }
strings:
  ispa.timepicker.start: Start time
  ispa.timepicker.end: End time
  ispa.timepicker.clear: Clear
  ispa.timepicker.hour: Hour
  ispa.timepicker.minute: Minute
  ispa.timepicker.second: Second
  ispa.timepicker.period: AM or PM
  ispa.datepicker.ok: OK
depends_on: [time-picker]
gate: [light, dark, 375px, keyboard, reduced-motion, axe, no-console-errors]
replaces:
  antd: a-time-range-picker
  props: { value: modelValue, valueFormat: valueFormat, format: format, use12Hours: use12Hours, hourStep: hourStep, minuteStep: minuteStep, secondStep: secondStep, allowClear: allowClear, placeholder: placeholder, separator: separator, disabled: disabled, size: size, status: status }
  events: { change: change, openChange: openChange, ok: ok, focus: focus, blur: blur }
  slots: { suffixIcon: suffixIcon }
  values: { size: { small: xs, middle: base, large: lg } }
  unsupported: [open, defaultValue, disabledTime, getPopupContainer, popupClassName, dropdownClassName, popupStyle, inputReadOnly, locale, bordered, allowEmpty, autofocus, placement, needConfirm]
---

# Time range picker

The ant-design `a-time-range-picker` (`a-time-picker` with `is-range` in ant-design-vue). It is the time picker twice.

- The value is `[start, end]` in the same types as the time picker.
- **OK** commits the start and moves to the end; **OK** on the end commits the pair. If the end is before the start, the two swap.
- Each field can be typed in.

## Expressive

Same as the time picker.
