---
id: add-to-calendar
status: beta
summary: A button that opens a small menu of links to add one event to Google Calendar, Outlook.com or any calendar app through an .ics file, with no request to a third party until the visitor chooses.
anatomy: [root, trigger, menu, link]
api:
  props:
    title: { type: string, default: '' }
    start: { type: string, default: '' }
    end: { type: string, default: '' }
    location: { type: string, default: '' }
    description: { type: string, default: '' }
    url: { type: string, default: '' }
    repeat: { type: string, default: none, values: [none, daily, weekly, monthly, yearly] }
    until: { type: string, default: '' }
    label: { type: string, default: '' }
    filename: { type: string, default: event.ics }
    variant: { type: string, default: default }
    size: { type: string, default: sm, values: [xs, sm, base, md, lg] }
  slots: []
  events: []
states: [closed, open]
keyboard:
  - { keys: [Enter, Space, ArrowDown], action: 'on the button: open the menu and move the focus to the first link' }
  - { keys: [ArrowDown, ArrowUp], action: 'in the menu: move to the next or previous link', wraps: true }
  - { keys: [Home, End], action: 'in the menu: move to the first or last link' }
  - { keys: [Escape], action: 'close the menu and move the focus back to the button' }
  - { keys: [Tab], action: 'close the menu and move on' }
aria:
  attributes: [aria-haspopup, aria-expanded, aria-label]
motion:
  - { part: menu, property: [opacity], duration: base, curve: --ease-standard, reduced: appears at once }
footprint: { width: fluid, height: 'the height of the chosen button size; the menu floats below it and adds nothing to the page height' }
strings:
  ispa.add-to-calendar.label: Add to calendar
  ispa.add-to-calendar.google: Google Calendar
  ispa.add-to-calendar.outlook: Outlook.com
  ispa.add-to-calendar.ics: Apple Calendar or other app (.ics)
depends_on: [button, dropdown]
gate: [light, dark, 375px, keyboard, reduced-motion, axe, no-console-errors]
---

# Add to calendar

Inspired by Lucian UX/UI Prompt #059 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#059

For the time of a Mass, a meeting or an event. The component only builds links: no script or SDK of a calendar service
is loaded, and nothing is sent to one until the visitor opens a link.

- `title` (required) and `start` (required) describe the event. `start` is an ISO string:
  - with an offset or `Z` (`2026-12-24T23:30:00+07:00`) it is a fixed moment, written in UTC (`20261224T163000Z`);
  - with no offset (`2026-12-24T23:30:00`) it is floating local time: the calendar shows it at that clock time wherever
    the visitor is;
  - a date alone (`2026-12-24`) is an all-day event.
- `end` takes the same forms. Left out, or not after the start, the event lasts one hour. With a moment, an end with no
  offset is read in the offset of the start. For an all-day event `end` is the last day (default: the start day); the
  calendar is given the day after it, as the format wants.
- `location` and `description` are plain text. `url` is added to the end of the description on its own line.
- `repeat` is `none` (default), `daily`, `weekly`, `monthly` or `yearly`. `until` is the last day of the repetition,
  inclusive (the end of that day in the offset of the start).
- `label` is the name of the button; it falls back to the string `ispa.add-to-calendar.label`. `variant` and `size` go
  to the button.
- With a missing title, or a `start` that is not a date, nothing is rendered.

## The menu

The button opens the `dropdown` menu with up to three links:

- **Google Calendar**: a link to the "create event" page with the event filled in, and the rule when it repeats. Opens
  in a new tab with `rel="noopener"`.
- **Outlook.com**: the same for Outlook.com, with `allday=true` for an all-day event. Its link cannot repeat, so this
  item is not shown when `repeat` is not `none`.
- **Apple Calendar or other app (.ics)**: a `data:text/calendar` link with the `download` attribute set to `filename`
  (default `event.ics`). It is built from the event, so it needs no server.

## The .ics file

Written to RFC 5545: lines end with CRLF; a line is folded at 75 octets (octets, not characters, so Vietnamese text
folds sooner, and a multi-byte character is never split); `\`, `;`, `,` and line breaks are escaped. `PRODID` is
`-//iSPA//Element//EN`. `UID` is a hash of the title and the start, at `ispa-element`, so the same event keeps the same
identity. `DTSTAMP` is the start in UTC (a floating start is written as if it were UTC), so the file for one event
never changes between two renders. A repeating event carries `RRULE:FREQ=…`, with `;UNTIL=…` when `until` is set.

## Blade

`<x-ispa::add-to-calendar>` renders every link on the server, so they work with no script; only the menu needs Alpine.
The same input gives the same links and a byte-identical file as the script, because the PHP helper
`IspaTech\Element\Blade\Calendar` and the core module read the same cases (`packages/contracts/fixtures/add-to-calendar.json`).

## Expressive

The menu fades in. Under reduced motion it appears at once.

A repeating event whose `start` has an offset or `Z` is written in UTC, so in a zone with daylight saving it moves by an
hour when the clocks change. For a repeating local event give the time without an offset.
