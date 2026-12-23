---
id: calendar
status: beta
summary: A month view of events. The grid always has six rows, so moving to another month never changes its height. Previous, next and today are links in Blade, so the month works with no script.
anatomy: [root, header, title, nav, grid, weekday, day, date, event, more, agenda]
api:
  props:
    month: { type: string, default: '' }
    events: { type: array, default: [] }
    weekStart: { type: number, default: 1 }
    selectable: { type: boolean, default: false }
    selected: { type: string, default: '' }
    maxEvents: { type: number, default: 3 }
    today: { type: string, default: '' }
    monthParam: { type: string, default: month }
  slots: [day, header-extra]
  events: ['update:month', 'update:selected', select, event-click]
states: [default, selectable, selected, today, outside-month]
keyboard:
  - { keys: [ArrowLeft, ArrowRight], action: 'when selectable, on a date: move the focus one day back or forward' }
  - { keys: [ArrowUp, ArrowDown], action: 'when selectable, on a date: move the focus one week back or forward' }
  - { keys: [Home, End], action: 'when selectable, on a date: move the focus to the first or last day of the week' }
  - { keys: [PageUp, PageDown], action: 'when selectable, on a date: show the previous or next month and keep the focus on the same day of the month' }
  - { keys: [Enter, Space], action: 'when selectable, on a date: select it' }
  - { keys: [Enter, Space], action: 'on "+N more": show or hide the rest of the events of that day' }
aria:
  attributes: [aria-current, aria-pressed, aria-label, aria-live, aria-expanded]
motion: []
footprint: { width: fluid, height: 'fixed by six week rows: each row is h-12 below md and at least min-h-36 from md up; the list of days below md is extra and sits under the grid' }
strings:
  ispa.calendar.previous: Previous month
  ispa.calendar.next: Next month
  ispa.calendar.today: Today
  ispa.calendar.more: '+{count} more'
  ispa.calendar.empty: No events this month
  ispa.calendar.agenda: Events this month
depends_on: []
gate: [light, dark, 375px, keyboard, reduced-motion, axe, no-console-errors]
---

# Calendar

A month of events, for the schedule of a parish, a school or a team. It shows events; it does not pick a date range
(that is `range-picker`).

- `month` is `YYYY-MM`. Left empty it is the month of `today`. Vue: `v-model:month`. The component keeps its own month
  when the page does not bind it.
- `events` is a list of `{ title, start, end?, href?, color? }`:
  - `start` is `YYYY-MM-DD`, optionally followed by `T` or a space and `HH:MM`. Dates are read as written: there is no
    timezone conversion, because the server already gives local times. The event goes on the date part of `start`.
  - `end` is the last day, inclusive. An event whose `end` is after its start is shown on every day it covers inside
    the grid. An `end` that is not after the start is ignored.
  - An event with no title, or a `start` that is not a real date, is dropped.
  - On a day: all-day events (no time) come first, then by time, then by title.
  - `color` is a hex colour for the dot. Anything else gives the primary colour. The title is always `text-ink`, so
    contrast never depends on the event colour.
- `weekStart` is the first day of the week, 0 (Sunday) to 6. Default 1, Monday, as in Vietnam.
- `today` fixes "today" for a server render and for tests. Default: the real date.
- `maxEvents` is how many titles a cell shows before "+N more" (default 3). "+N more" is a button with `aria-expanded` (in Blade a native
  `<details>`, so it needs no script): it shows the rest of the day under it. Only an open day makes its row taller; another month starts closed.
- `selectable` turns the dates into buttons. `selected` is the picked day (`YYYY-MM-DD`); Vue: `v-model:selected`.
- `monthParam` is Blade only: the query parameter that previous, next and today set. The Vue adapter has no URL.

## Stable size

The grid is a `<table>` with six rows of seven days, always, so a month of four weeks and a month of six weeks have
the same height. Days outside the month are muted and still show their events. From `md` up a cell is at least
`min-h-36` and shows the titles (room for the date, three titles and "+N more", so the height is the same from one month to the next). Below `md` a cell is `h-12` and shows the date and dots only, and a list of the days
of the month that have events sits under the grid, so a phone reads the month with no tap.

## Markup

- The title is the month and year in the page language (`Intl.DateTimeFormat` in Vue; the Blade view uses Carbon's
  translated format). The `<caption>` repeats it, visually hidden.
- Weekday headers are `<th scope="col">` with the short name as text and the full name in `abbr`.
- With `selectable` the table has `role="grid"`, the dates are buttons and there is one tab stop in the grid (the
  selected date, else today, else the first of the month). Arrow keys move by a day or a week, Home and End go to the
  start or end of the week, PageUp and PageDown change the month, Enter and Space select. Moving past the shown month
  changes the month and keeps the focus on the date.
- Today has `aria-current="date"`. The selected date has `aria-pressed="true"`.
- An event title is a link when it has a safe `href` (`safeHref`: an address that runs code, such as `javascript:`, is dropped). Otherwise it is a button when the page listens for `event-click`, and
  plain text when not.
- Vue slots: `day` (scoped `{ date, events, inMonth, isToday }`) replaces the events inside a cell; `header-extra` sits
  in the header, for a "New event" button. Blade has no `day` slot; its `header-extra` slot works the same.

## Blade

`<x-ispa::calendar>` renders the whole month on the server. `events` can be a Collection, and its items arrays, objects or models; a date
object is read as its date and time, and at midnight as an all-day date. Previous, next and today are plain links that keep the
other query parameters and set `?month=YYYY-MM` (the name is `monthParam`), so the month works with no script. The
Alpine data `ispaCalendar` adds the keyboard when `selectable` and raises the DOM events `calendar-select`
(`detail.date`) and `calendar-month` (`detail.month`); `calendar-month` can be cancelled to handle the change in the
page. Moving by keyboard to a month that is not in the grid loads that month through the same link.

The month helpers are shared with Vue: the PHP class `IspaTech\Element\Blade\CalendarMonth` and the core module read
the same cases (`packages/contracts/fixtures/calendar.json`) and give the same grid and the same events for each day.

## Expressive

None. The month changes at once; the selected date only changes colour.
