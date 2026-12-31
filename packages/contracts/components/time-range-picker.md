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
    allowOvernight: { type: boolean, default: false }
    autoSwap: { type: boolean, default: false }
    disabled: { type: boolean | array, default: false }
    size: { type: string, default: base, values: [xs, sm, base, md, lg] }
    status: { type: string, default: '', values: ['', error, warning] }
  slots: [suffixIcon]
  events: [update:modelValue, change, openChange, ok, focus, blur, textError]
states: [closed, open, hover, focus, disabled, error, warning]
keyboard:
  - { keys: [ArrowDown], action: 'in the field: open the panel and move into it, to the chosen time or the first enabled one' }
  - { keys: [Enter], action: 'in the field: commit the typed text, or open the panel' }
  - { keys: [Escape], action: 'close the panel, drop the draft and the typed text and return to the field. In the field with the panel closed: drop typed text that is not the value' }
  - { keys: [Tab, Shift+Tab], action: 'in the field: close the panel and move on. In the panel: go to the next or previous stop (each column, OK); past the last or the first one the panel closes and the focus goes on from the field' }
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
  ispa.timepicker.panel: Time
  ispa.timepicker.next_day: Next day
  ispa.timepicker.swapped: Swapped
  ispa.timepicker.end_before_start: The end is before the start
  ispa.datepicker.next: Next
  ispa.timepicker.invalid: 'Use the format {format}'
  ispa.timepicker.incomplete: Enter both times
depends_on: [time-picker]
gate: [light, dark, 375px, keyboard, reduced-motion, axe, no-console-errors]
---

# Time range picker

It is the time picker twice.

- The value is `[start, end]` in the same types as the time picker.
- **OK** commits the start and moves to the end; **OK** on the end commits the pair. By keyboard, **OK** on the start moves the focus to the columns of the end. On the start the button reads **Next**.
- Each field can be typed in. The text is read by Enter and when the field is left, also while the panel is open. One end typed while the
  other is still missing stays in its field and is not a value yet: nothing is emitted and nothing is posted until the other end is known.
- Text that does not fit the format stays in its field, marked invalid, with `ispa.timepicker.invalid` under it.
- An end before the start is an invalid range: both times stay as entered, the end is marked invalid with `ispa.timepicker.end_before_start` under the field, **OK** on the end is off, and nothing is emitted, typed or chosen. Equal times are valid. A bound value in that order is marked the same way.
- `autoSwap` swaps the two instead, and the line after the end field says "Swapped".
- `allowOvernight` keeps the two as entered and the line says "Next day". It wins over `autoSwap`.
- A typed end that is out of order with an end that was not changed waits in its field, and nothing is emitted, until the other end is typed or the focus leaves the control. Then `autoSwap` decides whether the pair is swapped or refused. Escape in the open panel drops it. With `allowOvernight` nothing waits.

## Draft, commit and cancel

The panel works on a draft: nothing is emitted while the choice is being made.

- **Commit.** Without an **OK** button, the click that completes the choice (a day, or the second day of a range) commits and closes. With an **OK** button, **OK** commits, and so does Enter in the field: it takes a valid typed value, and what was chosen in the open panel. A preset is a complete choice and commits at once. A range commits once, with both ends.
- **Cancel.** Escape closes the panel and drops the draft and the typed text; the field shows the committed value again and has the focus. With the panel closed, Escape in the field drops typed text in the same way. Nothing else cancels: a control that means to cancel says so.
- **Leaving.** Tab out of the control, leaving its field, and a press outside are one thing, whatever is pressed: a button, another field or the empty page. A complete and valid choice commits, before the press does its work, and typed text is read. Half a pair, or a value that is refused, stays in the fields, marked invalid with the reason. A submit from a script does the same. Moving between the two fields of a range keeps the draft, and so does a change to another window.
- **Touch.** A finger acts when it is lifted. One that scrolls the page is no press: the panel stays open and the choice stays as it is.
- **Refused is refused everywhere.** A blocked value is refused by **OK**, by Enter, by leaving and by a submit alike, whether it was typed or chosen.
- **Clear** commits an empty value at once. `change` fires once for each commit and never for a cancelled draft.

## Text that is not accepted

As in the [date picker](date-picker.md#text-that-is-not-accepted), for each end. A refused text, an end that is missing beside a typed one (`ispa.timepicker.incomplete`) and a typed end before the start stop the submit.
A bound value in that order is only marked: it is the value, and it is sent, in every web package, until a person changes it.

An emptied end, an end that the page disabled (it keeps its value, so `autoSwap` does not swap it), and a submit while the panel is open work as in the [range picker](range-picker.md#text-that-is-not-accepted).

## Expressive

Same as the time picker.
