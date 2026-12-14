---
id: range-picker
status: beta
summary: Pair of fields that choose a start day and an end day from one calendar, with typing, presets and an optional time.
anatomy: [root, input, separator, suffix, clear, panel, header, month, year, grid, row, columnheader, cell, presets, preset, footer, ok, time]
api:
  props:
    modelValue: { type: array, default: null }
    valueFormat: { type: string, default: '' }
    format: { type: string, default: '' }
    picker: { type: string, default: date, values: [date, week, month, quarter, year] }
    disabledDate: { type: function, default: null }
    showTime: { type: boolean | object, default: false }
    allowClear: { type: boolean, default: true }
    placeholder: { type: array, default: [] }
    separator: { type: string, default: '' }
    presets: { type: array, default: [] }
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
  - { keys: [ArrowLeft, ArrowRight], action: 'move one day' }
  - { keys: [ArrowUp, ArrowDown], action: 'move one week' }
  - { keys: [PageUp, PageDown], action: 'move one month, one year with Shift' }
  - { keys: [Home, End], action: 'go to the start and the end of the week' }
  - { keys: [Enter, Space], action: 'choose the focused day; a disabled day cannot be chosen' }
aria:
  role: combobox
  item_role: gridcell
  attributes: [aria-expanded, aria-controls, aria-haspopup, aria-invalid, aria-label, aria-selected, aria-disabled, aria-current, aria-labelledby, aria-live]
motion:
  - part: panel
    property: [opacity]
    duration: base
    curve: standard
    reduced: appears at once
  - part: cell
    property: [background-color]
    duration: fast
    curve: standard
    reduced: changes at once
footprint: { width: fluid, min_width: '288px by default; a width class on the root changes it', height: '24px xs, 28px sm, 32px base, 36px md, 40px lg' }
strings:
  ispa.rangepicker.start: Start date
  ispa.rangepicker.end: End date
  ispa.datepicker.clear: Clear
  ispa.datepicker.ok: OK
  ispa.datepicker.today: Today
  ispa.datepicker.previous_year: Previous year
  ispa.datepicker.previous_month: Previous month
  ispa.datepicker.next_month: Next month
  ispa.datepicker.next_year: Next year
  ispa.datepicker.previous_decade: Previous decade
  ispa.datepicker.next_decade: Next decade
  ispa.datepicker.choose_month: Choose a month
  ispa.datepicker.choose_year: Choose a year
  ispa.datepicker.calendar: Calendar
  ispa.datepicker.presets: Presets
  ispa.timepicker.hour: Hour
  ispa.timepicker.minute: Minute
  ispa.timepicker.second: Second
  ispa.timepicker.period: AM or PM
depends_on: [date-picker]
gate: [light, dark, 375px, keyboard, reduced-motion, axe, no-console-errors]
replaces:
  antd: a-range-picker
  props: { value: modelValue, valueFormat: valueFormat, format: format, picker: picker, disabledDate: disabledDate, showTime: showTime, allowClear: allowClear, placeholder: placeholder, separator: separator, presets: presets, disabled: disabled, size: size, status: status }
  events: { change: change, openChange: openChange, ok: ok, focus: focus, blur: blur }
  slots: { suffixIcon: suffixIcon }
  values: { size: { small: xs, middle: base, large: lg } }
  unsupported: [open, defaultValue, defaultPickerValue, ranges, disabledTime, getPopupContainer, popupClassName, dropdownClassName, popupStyle, dropdownStyle, inputReadOnly, locale, bordered, mode, allowEmpty, showToday, renderExtraFooter, onCalendarChange, id, autofocus, placement, showNow, needConfirm]
---

# Range picker

The ant-design `a-range-picker`. It shares the calendar of the date picker, with these differences.

- The value is `[start, end]`, in the same types as the date picker (dayjs, string with `valueFormat`, `Date`).
- Choosing the first day sets the start and moves to the end; choosing the second commits. If the second day is
  before the first, the two swap, so the start is never after the end.
- The days between the start and the day under the pointer or the focus show as the range while the end is open.
- One calendar is shown, not two side by side: it fits a phone, and the month and year buttons reach any month.
  `ranges` of ant-design becomes `presets`.
- Each field can be typed in; focusing the other field switches which end the next day sets.
- With `showTime` the range commits with **OK** once both ends have a day and a time.

## Expressive

Same as the date picker.
