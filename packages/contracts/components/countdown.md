---
id: countdown
status: beta
summary: The time left until a date, in days, hours, minutes and seconds, ticking every second, with the date written below for visitors without JavaScript.
anatomy: [root, unit, value, digit, unit-label, date, ended, summary]
api:
  props:
    to: { type: string | number }
    units: { type: array, default: [days, hours, minutes, seconds] }
    label: { type: string, default: '' }
    showDate: { type: boolean, default: true }
    locale: { type: string, default: '' }
    look: { type: string, default: default, values: [default, flip] }
  slots: []
  events: [finish]
states: [running, ended]
keyboard: []
aria:
  role: timer
  attributes: [aria-label, aria-hidden]
motion:
  - { part: value, property: [opacity, translate], duration: base, curve: --ease-smooth, reduced: changes at once }
  - { part: digit, property: [opacity, transform], duration: 300ms, curve: --ease-smooth, reduced: changes at once }
footprint: { width: fluid, height: 'the number boxes plus their unit words, and one line for the date; the same in the ended state' }
strings:
  ispa.countdown.label: Countdown
  ispa.countdown.days: Days
  ispa.countdown.hours: Hours
  ispa.countdown.minutes: Minutes
  ispa.countdown.seconds: Seconds
  ispa.countdown.ended: Ended
  ispa.countdown.left: '{time} left'
depends_on: []
gate: [light, dark, 375px, keyboard, reduced-motion, axe, no-console-errors]
---

# Countdown

Inspired by Lucian UX/UI Prompt #265 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#265

For a sale that ends, an event that starts or a deadline. One box per unit, each with a two-digit number and the unit
word below it.

- `to` is required: an ISO 8601 string with an offset (`2027-03-01T00:00:00+07:00`) or epoch milliseconds. The Blade
  view also takes a `DateTimeInterface`. A value that is not a time makes the Blade view throw; the Vue component
  warns in development and shows the ended state.
- `units`: which boxes to show, in any order they are always shown from the largest to the smallest. The largest unit
  listed takes the remainder, so with `['hours', 'minutes']` two days and three hours show as 51 hours.
- `label`: the accessible name. Falls back to the string `ispa.countdown.label`.
- `showDate`: a muted line under the boxes with the target date and time, a `<time datetime>` formatted by
  `Intl.DateTimeFormat` in the visitor's time zone with `locale` (empty takes the app locale). Without JavaScript this
  line is all the visitor sees.
- Every tick is computed from the clock, never by taking one second off, so a tab left in the background for hours shows
  the right time as soon as it is visible again.
- A target that is now, in the past or invalid shows the ended state at once, never a negative number or `NaN`: the boxes
  are replaced by the string `ispa.countdown.ended` in the same space, and `data-state` is `ended`.
- `finish` fires once, when the time runs out while the page is open. The Blade view raises `ispa-countdown-finish` on
  the root.
- The server renders `--` in every box, so the boxes already have their final size and nothing moves when the script
  fills them. The numbers use `tabular-nums`.
- The boxes are hidden from assistive technology (`aria-hidden`). A text only for screen readers says the time left in
  words ("2 days, 3 hours left") and is updated once a minute; there is no live region, because an announcement every
  second is noise. The root is a `timer` and does not announce on its own.

## Flip look

`look="flip"` draws each unit as a taller card with two digits in `tabular-nums` and a hairline across the middle, with
the unit word below. The card has the same width and height before and after the script runs, and in the ended
state. The accessible text does not change: the cards are `aria-hidden` and the summary for screen readers is the same.

## Expressive

Under `data-motion="expressive"` a number that changes slides in from below with a fade. In the flip look only the
digit that changed turns in, with `rotateX` and a perspective over 300ms (transform and opacity only). Under the calm
preset and under reduced motion every number changes at once.

A string is an ISO 8601 date or a string of digits (epoch ms). Always give a date with a time its offset or `Z`: without
one the Blade view reads it in the application's time zone and the browser in each visitor's own, so they can disagree.
