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
    inputFormats: { type: array, default: [] }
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
  events: [update:modelValue, change, openChange, ok, focus, blur, textError]
states: [closed, open, hover, focus, disabled, error, warning]
keyboard:
  - { keys: [ArrowDown], action: 'in the field: open the panel and move into it, to the chosen day or the first enabled one' }
  - { keys: [Enter], action: 'in the field: commit the typed text, or open the panel' }
  - { keys: [Escape], action: 'close the panel, drop the draft and the typed text and return to the field. In the field with the panel closed: drop typed text that is not the value' }
  - { keys: [Tab, Shift+Tab], action: 'in the field: close the panel and move on. In the panel: go to the next or previous stop (the presets, the header buttons, the grid, each time column, the footer buttons); past the last or the first one the panel closes and the focus goes on from the field' }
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
  ispa.rangepicker.incomplete: Enter both dates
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
  ispa.datepicker.blocked: This date is not available
  ispa.datepicker.invalid: 'Use the format {format}'
  ispa.datepicker.choose: Choose it in the calendar
depends_on: [date-picker]
gate: [light, dark, 375px, keyboard, reduced-motion, axe, no-console-errors]
---

# Range picker

It shares the calendar of the date picker, with these differences.

- The value is `[start, end]`, in the same types as the date picker (dayjs, string with `valueFormat`, `Date`).
- Choosing the first day sets the start and moves to the end; choosing the second commits. If the second day is
  before the first, the two swap, so the start is never after the end. With an empty range the end can be chosen first; it is kept when the start follows.
- The days between the start and the day under the pointer or the focus show as the range while the end is open.
- One calendar is shown, not two side by side: it fits a phone, and the month and year buttons reach any month.
  Quick ranges are set with `presets`.
- Each field can be typed in; focusing the other field switches which end the next day sets. The text is read by Enter and when the field is left, also while the panel is open. One end typed while the
  other is still missing stays in its field and is not a value yet: nothing is emitted and nothing is posted until the other end is known. When the focus leaves the control, the missing end is marked with `ispa.rangepicker.incomplete`.
  A typed end that is out of order with an end that was not changed waits in its field until the other end is typed or the focus leaves the control.
- Text that fits neither `format` nor one of the `inputFormats`, or is a disabled day, stays in its field, marked invalid, with the reason under it. `inputFormats` works for both ends as in the [date picker](date-picker.md).
- With `showTime` the range commits with **OK** once both ends have a day and a time.

## Draft, commit and cancel

The panel works on a draft: nothing is emitted while the choice is being made.

- **Commit.** Without an **OK** button, the click that completes the choice (a day, or the second day of a range) commits and closes. With an **OK** button, **OK** commits, and so does Enter in the field: it takes a valid typed value, and what was chosen in the open panel. A preset is a complete choice and commits at once. A range commits once, with both ends.
- **Cancel.** Escape closes the panel and drops the draft and the typed text; the field shows the committed value again and has the focus. With the panel closed, Escape in the field drops typed text in the same way. Nothing else cancels: a control that means to cancel says so.
- **Leaving.** Tab out of the control, leaving its field, and a press outside are one thing, whatever is pressed: a button, another field or the empty page. A complete and valid choice commits, before the press does its work, and typed text is read. Half a pair, or a value that is refused, stays in the fields, marked invalid with the reason. A submit from a script does the same. Moving between the two fields of a range keeps the draft, and so does a change to another window.
- **Touch.** A finger acts when it is lifted. One that scrolls the page is no press: the panel stays open and the choice stays as it is.
- **Refused is refused everywhere.** A blocked value is refused by **OK**, by Enter, by leaving and by a submit alike, whether it was typed or chosen.
- **Clear** commits an empty value at once. `change` fires once for each commit and never for a cancelled draft.

## Text that is not accepted

As in the [date picker](date-picker.md#text-that-is-not-accepted), for each end. An end whose text was refused, or one that is missing beside a typed one, stops the submit and gets the focus.
The old value of a refused end is not used: a new start does not commit with it.

- Emptying one end does not bring its date back: that end is missing (`ispa.rangepicker.incomplete`) until it is entered, both are emptied, or Escape drops it. Emptying both clears the range, or with `allow-clear` off brings it back.
- An end that the page disabled (`:disabled="[false, true]"`) and that is empty is not missing: the pair is committed with `null` for it.
- The page fixes the value of an end that it disabled, and so does `readonly` on one native input in HTML, Astro and Svelte. A choice for the other end does not clear it, the panel does not go on to it, and the two do not swap: an order that is wrong is refused (`ispa.timepicker.end_before_start`).
- A submit, or a `validate()` of an `IForm` (Vue), while the panel is open counts what the fields show: a chosen pair is sent, and a new start without an end is refused. That includes a choice which **OK** has not confirmed. A missing end that is opened again shows the month of the other one.
- HTML, Astro and Svelte have pairs with an open end: two native inputs, of which one may be empty. There a pair that was typed or emptied to one end, or confirmed with **OK**, is a value. Half a choice in the panel is not, and stops the submit.

## Expressive

Same as the date picker.
