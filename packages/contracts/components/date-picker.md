---
id: date-picker
status: beta
summary: Field that chooses a day, week, month, quarter or year from a calendar, with typing, presets and an optional time.
anatomy: [root, input, suffix, clear, panel, header, month, year, grid, row, columnheader, cell, presets, preset, footer, today, ok, time]
api:
  props:
    modelValue: { type: string | number | object, default: null }
    valueFormat: { type: string, default: '' }
    format: { type: string, default: '' }
    picker: { type: string, default: date, values: [date, week, month, quarter, year] }
    disabledDate: { type: function, default: null }
    showTime: { type: boolean | object, default: false }
    allowClear: { type: boolean, default: true }
    placeholder: { type: string, default: '' }
    presets: { type: array, default: [] }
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
  - { keys: [ArrowLeft, ArrowRight], action: 'move one day' }
  - { keys: [ArrowUp, ArrowDown], action: 'move one week' }
  - { keys: [PageUp, PageDown], action: 'move one month, one year with Shift' }
  - { keys: [Home, End], action: 'go to the start and the end of the week' }
  - { keys: [Enter, Space], action: 'choose the focused day; a disabled day cannot be chosen' }
  - { keys: [ArrowLeft, ArrowRight, ArrowUp, ArrowDown], action: 'month, quarter and year grids: move one cell, three with up and down' }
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
footprint: { width: fluid, min_width: '192px by default; a width class on the root changes it', height: '24px xs, 28px sm, 32px base, 36px md, 40px lg' }
strings:
  ispa.datepicker.placeholder: Select date
  ispa.datepicker.clear: Clear
  ispa.datepicker.today: Today
  ispa.datepicker.ok: OK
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
  ispa.timepicker.now: Now
depends_on: []
gate: [light, dark, 375px, keyboard, reduced-motion, axe, no-console-errors]
replaces:
  antd: a-date-picker
  props: { value: modelValue, valueFormat: valueFormat, format: format, picker: picker, disabledDate: disabledDate, showTime: showTime, allowClear: allowClear, placeholder: placeholder, presets: presets, disabled: disabled, size: size, status: status }
  events: { change: change, openChange: openChange, ok: ok, focus: focus, blur: blur }
  slots: { suffixIcon: suffixIcon }
  values: { size: { small: xs, middle: base, large: lg } }
  unsupported: [open, defaultValue, defaultPickerValue, defaultOpen, ranges, showToday, renderExtraFooter, disabledTime, getPopupContainer, popupClassName, dropdownClassName, popupStyle, dropdownStyle, inputReadOnly, locale, bordered, mode, nextIcon, prevIcon, superNextIcon, superPrevIcon, needConfirm, cellRender, dateRender, monthCellRender, autofocus, placement, hideDisabledOptions, showNow]
---

# Date picker

The ant-design `a-date-picker`: a field you can type in, and a calendar panel under it. The panel is placed by the
same floating layer as a select, so it flips and shifts inside the viewport and follows the expressive switches.

## Value

- A **dayjs** value comes back as dayjs. A **string** comes back as a string written with `valueFormat`. A `Date`
  comes back as a `Date`. With no value yet, `valueFormat` set gives a string and otherwise a dayjs value, as in
  ant-design. `dayjs` is an optional peer: it is loaded only when a dayjs value is needed.
- `format` is what the field shows (`YYYY-MM-DD`, with time `YYYY-MM-DD HH:mm:ss`, `YYYY-MM` for `month`,
  `YYYY-[Q]Q` for `quarter`, `YYYY` for `year`, `YYYY-[W]WW` for `week`). Tokens: `YYYY YY MM M DD D HH H hh h mm m ss s A a Q WW W` and `[text]`.
  Names (`MMMM`) show but cannot be typed back.
- A `week`, `month`, `quarter` or `year` value is the first day of that period.
- Choosing a day keeps the time of the current value, or midnight when there is none.

## Panel

- The header has buttons for the previous and next year and month, and one each for the month and the year: they
  open the month grid and the year grid. A `month`, `quarter` or `year` picker starts on that grid.
- Month and weekday names, and the first day of the week, come from `Intl` and the plugin's `locale`.
- `disabledDate(current)` receives a dayjs value (a `Date` when dayjs is not loaded). A disabled day carries
  `aria-disabled` and cannot be chosen; the keyboard can still reach it.
- `showTime` (or `{ format, use12Hours, hourStep, minuteStep, secondStep }`) adds hour, minute and second columns.
  The value is committed with **OK**; without `showTime` choosing a day commits and closes.
- `presets`: `[{ label, value }]`; a click sets the value. A **Today** button follows the grid.
- Typing: Enter or leaving the field reads the text with `format`; text that does not fit, or a disabled day, goes back to the value.

## Panel width

The panel is one calendar wide (about 17rem) and is kept inside the viewport, so it fits a 320px screen.

## Expressive

The panel pops in from the field and takes the frosted surface under the opt-in switches; nothing changes without them.
