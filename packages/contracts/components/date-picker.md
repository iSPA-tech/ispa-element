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
  - { keys: [Escape], action: 'close the panel, drop the draft and return to the field' }
  - { keys: [Tab, Shift+Tab], action: 'in the field: close the panel and move on. In the panel: go to the next or previous stop (the presets, the header buttons, the grid, each time column, the footer buttons); past the last or the first one the panel closes and the focus goes on from the field' }
  - { keys: [ArrowLeft, ArrowRight], action: 'move one day' }
  - { keys: [ArrowUp, ArrowDown], action: 'move one week' }
  - { keys: [PageUp, PageDown], action: 'move one month, one year with Shift' }
  - { keys: [Home, End], action: 'go to the start and the end of the week' }
  - { keys: [Enter, Space], action: 'choose the focused day; a disabled day cannot be chosen; on a button of the panel: press it' }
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
  ispa.datepicker.blocked: This date is not available
  ispa.datepicker.invalid: 'Use the format {format}'
depends_on: []
gate: [light, dark, 375px, keyboard, reduced-motion, axe, no-console-errors]
---

# Date picker

A field you can type in, and a calendar panel under it. The panel is placed by the
same floating layer as a select, so it flips and shifts inside the viewport and follows the expressive switches.

## Value

- A **dayjs** value comes back as dayjs. A **string** comes back as a string written with `valueFormat`. A `Date`
  comes back as a `Date`. With no value yet, `valueFormat` set gives a string and otherwise a dayjs value. `dayjs` is an optional peer: it is loaded only when a dayjs value is needed.
- `format` is what the field shows (`YYYY-MM-DD`, with time `YYYY-MM-DD HH:mm:ss`, `YYYY-MM` for `month`,
  `YYYY-[Q]Q` for `quarter`, `YYYY` for `year`, `GGGG-[W]WW` for `week`). Tokens: `YYYY YY MM M DD D HH H hh h mm m ss s A a Q WW W GGGG` and `[text]`.
  Names (`MMMM`) and weeks show but cannot be typed back. `GGGG` is the year an ISO week belongs to: the week of 2025-12-29 is `2026-W01`.
- A `week`, `month`, `quarter` or `year` value is the first day of that period.
- Choosing a day keeps the time of the current value, or midnight when there is none.

## Draft, commit and cancel

The panel works on a draft: nothing is emitted while the choice is being made.

- **Commit.** Without an **OK** button, the click that completes the choice (a day, or the second day of a range) commits and closes. With an **OK** button, **OK** commits, and so does Enter in the field with a valid typed value. A preset is a complete choice and commits at once. A range commits once, with both ends.
- **Cancel.** Escape and a press outside close the panel and drop the draft and the typed text; the field shows the committed value again, and Escape returns the focus to the field.
- **Leaving.** Tab out of the control, or leaving its field, commits a complete and valid draft. Moving between the two fields of a range keeps the draft.
- **Clear** commits an empty value at once. `change` fires once for each commit and never for a cancelled draft.

## Panel

- The header has buttons for the previous and next year and month, and one each for the month and the year: they
  open the month grid and the year grid, and a keyboard focus on them moves into that grid. A `month`, `quarter` or `year` picker starts on that grid.
- Month and weekday names, and the first day of the week, come from `Intl` and the plugin's `locale`.
- `disabledDate(current)` receives a dayjs value (a `Date` when dayjs is not loaded). A disabled day carries
  `aria-disabled` and cannot be chosen; the keyboard can still reach it.
- `showTime` (or `{ format, use12Hours, hourStep, minuteStep, secondStep }`) adds hour, minute and second columns.
  The value is committed with **OK**; without `showTime` choosing a day commits and closes.
- `presets`: `[{ label, value }]`; a click sets the value. A **Today** button follows the grid.
- Typing: Enter or leaving the field reads the text with `format`; text that does not fit, a time that does not exist (`10:75`)
  or a disabled day stays in the field, marked invalid, with the reason under it. Text typed while the panel is open is read the same way when Tab closes the panel.

## Focus in the panel

The grid is one stop and each time column is one stop: the arrow keys move inside them. Tab and Shift+Tab move between the stops, so a value
that needs **OK** can be chosen and committed with the keyboard only. The panel is not a focus trap: Tab past the last stop closes it and goes on
from the field.

## Blade

`model-value` is a string in `value-format`, or a date object (an Eloquent date cast).

## Panel width

The panel is one calendar wide (about 17rem) and is kept inside the viewport, so it fits a 320px screen.

## Flutter

`showIspaDatePicker` opens the calendar from anything that can be pressed, such as a row of a list, and gives the
chosen day, or null when it was closed.

## Expressive

The panel pops in from the field and takes the frosted surface under the opt-in switches; nothing changes without them.
