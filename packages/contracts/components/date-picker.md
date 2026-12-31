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
    inputFormats: { type: array, default: [] }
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
  ispa.datepicker.choose: Choose it in the calendar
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
  Month names (`MMMM`, `MMM`) are read back as the field writes them, in the locale of the plugin and in upper or lower case. Weeks show but cannot be typed: the field then says to use the calendar. `GGGG` is the year an ISO week belongs to: the week of 2025-12-29 is `2026-W01`.
- `inputFormats` lists other formats that a person may type: `['D/M/YYYY', 'YYYYMMDD']` beside a `format` of `D MMM YYYY`. See "Other formats to type".
- A `week`, `month`, `quarter` or `year` value is the first day of that period.
- Choosing a day keeps the time of the current value, or midnight when there is none.

## Draft, commit and cancel

The panel works on a draft: nothing is emitted while the choice is being made.

- **Commit.** Without an **OK** button, the click that completes the choice (a day, or the second day of a range) commits and closes. With an **OK** button, **OK** commits, and so does Enter in the field: it takes a valid typed value, and what was chosen in the open panel. A preset is a complete choice and commits at once. A range commits once, with both ends.
- **Cancel.** Escape closes the panel and drops the draft and the typed text; the field shows the committed value again and has the focus. With the panel closed, Escape in the field drops typed text in the same way. Nothing else cancels: a control that means to cancel says so.
- **Leaving.** Tab out of the control, leaving its field, and a press outside are one thing, whatever is pressed: a button, another field or the empty page. A complete and valid choice commits, before the press does its work, and typed text is read. Half a pair, or a value that is refused, stays in the fields, marked invalid with the reason. A submit from a script does the same. Moving between the two fields of a range keeps the draft, and so does a change to another window.
- **Touch.** A finger acts when it is lifted. One that scrolls the page is no press: the panel stays open and the choice stays as it is.
- **Refused is refused everywhere.** A blocked value is refused by **OK**, by Enter, by leaving and by a submit alike, whether it was typed or chosen.
- **Clear** commits an empty value at once. `change` fires once for each commit and never for a cancelled draft.

## Panel

- The header has buttons for the previous and next year and month, and one each for the month and the year: they
  open the month grid and the year grid. Their name is what they show, and `title` says what they do. A keyboard focus on them moves into that grid. A `month`, `quarter` or `year` picker starts on that grid.
- Month and weekday names, and the first day of the week, come from `Intl` and the plugin's `locale`.
- `disabledDate(current)` receives a dayjs value (a `Date` when dayjs is not loaded). A disabled day carries
  `aria-disabled` and cannot be chosen; the keyboard can still reach it.
- In HTML, Astro and Svelte a date outside `min` and `max` of the native input is refused in the same way, a typed one too, and also with `novalidate`.
- `showTime` (or `{ format, use12Hours, hourStep, minuteStep, secondStep }`) adds hour, minute and second columns.
  The value is committed with **OK**; without `showTime` choosing a day commits and closes.
- `presets`: `[{ label, value }]`; a click sets the value. A **Today** button follows the grid.
- Typing: Enter or leaving the field reads the text with `format`; text that does not fit, a time that does not exist (`10:75`)
  or a disabled day stays in the field, marked invalid, with the reason under it. Text typed while the panel is open is read the same way when Tab or a press outside closes the panel.
  A text that two dates fit is refused, not guessed.

## Other formats to type

A field that shows `31 Dec 2026` is pleasant to read and slow to type. `inputFormats` says which other ways of writing a date the field takes, in Vue, React and Blade. It is empty by default, and then only `format` is read.

- The field shows `format` and the value has `valueFormat`, whatever was typed: `31/12/2026` becomes `31 Dec 2026` when the text is read. A pasted text is read in the same way as a typed one.
- `format` comes first. Only a text that does not fit it is read with the others.
- **Nothing is guessed.** The order of day and month comes from the format that the page wrote, never from the language of the page or the browser. When two of the formats read two different dates, as `D/M/YYYY` and `M/D/YYYY` do with `01/02/2027`, the text is refused. `31/12/2026` fits only one of them and is taken.
- A day that does not exist (`29/2/2027`), half a date and a blocked day are refused as below, and the message names `format`.
- A format without a time, in a picker with `showTime`, keeps the time of the value, as a day chosen in the panel does; without a value the time is 00:00.
- The dates are days of the calendar of the browser. No time zone is read or converted.
- `D` and `M` take one or two digits, `DD` and `MM` always two. `YY` is a year from 2000 to 2099.
- A `week` picker does not use them: a week is chosen in the calendar.
- Blade: without JavaScript the form posts the text as it was typed, so a server that wants to accept it has to read these formats too.

## Text that is not accepted

This holds in every web package. While a person types, nothing is checked. The text is read by Enter, by leaving the field, by a press outside, by **OK**, and by a submit, or a `validate()` of an `IForm` (Vue), that leaves no field first.
A key that belongs to an input method (Vietnamese Telex, pinyin) reads nothing and closes nothing.
What fits neither `format` nor one of the `inputFormats`, a day that does not exist (`31/02/2027`) and a day that `disabledDate` blocks are refused:

- The text stays in the field, which is marked invalid with the reason under it. Nothing is guessed. The refusal ends when the text is corrected or emptied, when Escape drops it, when a value is chosen in the panel, when the page writes another value, and with a reset. Text that a person is still typing also goes when the page disables the picker: the field then shows the value that is sent.
- What `format` does not show comes from the value: `6 May` typed in `D MMM` keeps the year, and the text of a time keeps its day. Without a value it is of today. A day needs no time in its text, so a new day has the time 00:00.
- **The model keeps the last accepted value** and nothing is emitted for the text, so no code of the page meets a `null` that nobody chose. Whoever sends has to know that the field shows something else:
- **In a named item of an `IForm` (Vue)** the form asks the field. A submit gives `finishFailed` with the item and the reason in `errorFields`, in place of what its rules say about the old value, and focuses the field; `validate()` rejects in the same way. `clearValidate()` takes the message away and not the text, which is refused again at the next submit. The `submit` event of the form still comes first: send in `finish`.
- **In an item without a name, or in none (Vue)**, the picker stops the submit of the `IForm` itself, without `finishFailed`. `validate()` of the whole form rejects too, with `name: []` for that picker; `validate(names)` does not ask it.
- **In any other form, and in every form of the other packages**, the input has the reason as its custom validity, so the browser stops the submit, and `checkValidity()` and `validationMessage` tell a script. A submit that a script causes while the text is still being typed is stopped too, also with `novalidate` on the form. When that text is a new date, or a choice that **OK** has not confirmed, Vue, and Blade with `x-model`, stop the submit once and make it again, by the same button, after the page has rendered, so a hidden input has the new date. The page's own handler gets only the second one; a listener in the capture phase on the form or above it gets both, and the first one has the old value. The submit is not made again when the picker is replaced as its value changes, as with a `:key` made of the value. A button with `formnovalidate` skips this check and sends the form as it is; its `submit` event still comes, so a handler of the page can stop it. `form.submit()` in a script raises no event, and nothing can stop it. In both cases the server has to check the date.
- **A picker that goes away takes the refusal along**, as in a wizard that takes its steps away with `v-if`: the model still has the old value, and `textError` gives an empty string. Call `validate()` before you change the step. `KeepAlive` keeps the refusal, but nobody sees it: a submit is stopped and `textError` gives the reason again.
- **The old value is not in the form data** while HTML, Astro, Svelte, Alpine and Blade refuse a text: the native inputs lose their `name`, and the hidden inputs of Blade are disabled, until the refusal ends. A React picker with a `name` posts the text that it shows, never the old one, and a page that sends its own state does so from `onSubmit`, which does not run.
- **Without a form**, `textError` gives the reason when text is refused, and an empty string when that ends. Save only while it is empty. It is `onTextError` in React, `ontexterror` in Svelte, the event `ispa:text-error` of the tag in HTML and Astro, and `text-error` of the root in Alpine and Blade, both with the reason in `detail`.
- **A page that sets its own custom validity** on the input keeps it: a picker takes away only what it set.
- **Text that the server wrote back** (Blade, `old()`) and that is no date is typed text: it stays, and the form is not sent with an empty value in its place.
- A picker that the page disables takes no part, and neither does one whose fields a disabled `<fieldset>` of the page disables. An `IForm` that is itself `disabled` still asks its pickers, because a form is disabled while it is saved.
- **A picker that is hidden** and holds refused text keeps stopping the submit, as an invalid control of the browser does. Its reason shows where it shows, so bring that part back, disable it with a `<fieldset>`, or take it away with `v-if`.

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

A value in UTC gives an answer in UTC, with the day and the time that were shown; pass `value.toLocal()` to show the time
of the person. Today is the day of the person.

## Expressive

The panel pops in from the field and takes the frosted surface under the opt-in switches; nothing changes without them.
