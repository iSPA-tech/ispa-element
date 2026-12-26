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
  ispa.datepicker.next: Next
  ispa.timepicker.invalid: 'Use the format {format}'
depends_on: [time-picker]
gate: [light, dark, 375px, keyboard, reduced-motion, axe, no-console-errors]
---

# Time range picker

It is the time picker twice.

- The value is `[start, end]` in the same types as the time picker.
- **OK** commits the start and moves to the end; **OK** on the end commits the pair. By keyboard, **OK** on the start moves the focus to the columns of the end. On the start the button reads **Next**. If the end is before the start, the two swap and the line after the end field says "Swapped". With `allowOvernight` they are kept as entered and the line says "Next day".
- Each field can be typed in. The text is read by Enter and when the field is left, also while the panel is open. One end typed while the
  other is still missing stays in its field and is not a value yet: nothing is emitted and nothing is posted until the other end is known. Escape does not commit.
- Text that does not fit the format stays in its field, marked invalid, with `ispa.timepicker.invalid` under it.
- A press outside or Tab keeps a chosen time that was not confirmed, when both ends are there.

## Expressive

Same as the time picker.
