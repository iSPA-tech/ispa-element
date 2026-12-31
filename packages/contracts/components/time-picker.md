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
  events: [update:modelValue, change, openChange, ok, focus, blur, textError]
states: [closed, open, hover, focus, disabled, error, warning]
keyboard:
  - { keys: [ArrowDown], action: 'in the field: open the panel and move into it, to the chosen time or the first enabled one' }
  - { keys: [Enter], action: 'in the field: commit the typed text, or open the panel' }
  - { keys: [Escape], action: 'close the panel, drop the draft and the typed text and return to the field. In the field with the panel closed: drop typed text that is not the value' }
  - { keys: [Tab, Shift+Tab], action: 'in the field: close the panel and move on. In the panel: go to the next or previous stop (each column, Now, OK); past the last or the first one the panel closes and the focus goes on from the field' }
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
  ispa.timepicker.panel: Time
  ispa.timepicker.invalid: 'Use the format {format}'
depends_on: []
gate: [light, dark, 375px, keyboard, reduced-motion, axe, no-console-errors]
---

# Time picker

The columns that show come from `format`: `HH:mm` has hours and minutes, `HH:mm:ss`
adds seconds, and `use12Hours` (or an `A` or `a` token) adds an AM and PM column.

## Draft, commit and cancel

The panel works on a draft: nothing is emitted while the choice is being made.

- **Commit.** Without an **OK** button, the click that completes the choice (a day, or the second day of a range) commits and closes. With an **OK** button, **OK** commits, and so does Enter in the field: it takes a valid typed value, and what was chosen in the open panel. A preset is a complete choice and commits at once. A range commits once, with both ends.
- **Cancel.** Escape closes the panel and drops the draft and the typed text; the field shows the committed value again and has the focus. With the panel closed, Escape in the field drops typed text in the same way. Nothing else cancels: a control that means to cancel says so.
- **Leaving.** Tab out of the control, leaving its field, and a press outside are one thing, whatever is pressed: a button, another field or the empty page. A complete and valid choice commits, before the press does its work, and typed text is read. Half a pair, or a value that is refused, stays in the fields, marked invalid with the reason. A submit from a script does the same. Moving between the two fields of a range keeps the draft, and so does a change to another window.
- **Touch.** A finger acts when it is lifted. One that scrolls the page is no press: the panel stays open and the choice stays as it is.
- **Refused is refused everywhere.** A blocked value is refused by **OK**, by Enter, by leaving and by a submit alike, whether it was typed or chosen.
- **Clear** commits an empty value at once. `change` fires once for each commit and never for a cancelled draft.

## Value

- A dayjs value comes back as dayjs, a string with `valueFormat` as a string (`'18:30'`), a `Date` as a `Date`. With no
  value, `valueFormat` set gives a string and otherwise a dayjs value of today at that time.
- A string value with no `valueFormat` is read and written with `format`.
- Choosing in a column changes the draft; **OK** commits it and closes the panel. **Now** sets the current time, moved back to the steps.
- `hourStep`, `minuteStep` and `secondStep` hide the options between the steps.

## Keyboard

The field moves into the columns with ArrowDown; ArrowLeft and ArrowRight change column and the arrows up and down move inside it.
Tab and Shift+Tab go from column to column and on to **Now** and **OK**, so a time can be committed with the keyboard only; Tab past the last
stop closes the panel and goes on from the field. A value between the steps selects nothing in its column, and the first option is the stop.

## Typing

Enter or leaving the field reads the text with `format`; text that does not fit or a time that does not exist (`10:75`) stays in the field,
marked invalid, with `ispa.timepicker.invalid` under it. Text typed while the panel is open is read the same way when Tab or a press outside closes the panel.

## Text that is not accepted

A value with no date, such as `02:30`, has no clock change: it is sent as it is shown on every day of the year. A `Date` or a dayjs value has a day, and an hour that this day skips is refused.

As in the [date picker](date-picker.md#text-that-is-not-accepted): the model keeps the last accepted time, a form is not sent, and `textError` tells a page without a form. A typed time keeps the day of the value; without a value it is of today.

## Flutter

`showIspaTimePicker` opens the wheels from anything that can be pressed and gives the time that OK confirms, or null
when it was closed.

## Expressive

The panel pops in from the field and takes the frosted surface under the opt-in switches.
