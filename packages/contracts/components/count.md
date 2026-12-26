---
id: count
status: beta
summary: Formatted number that animates to a new value, by counting up or by rolling its digits like an odometer.
anatomy: [root, value, digit-column, final-text]
api:
  props:
    value: { type: number | null, default: null }
    mode: { type: string, default: countup, values: [countup, odometer] }
    format: { type: object, default: {} }
    placeholder: { type: string, default: — }
    duration: { type: string, default: base, values: [instant, fast, base, slow, slower, slowest] }
    compact: { type: boolean, default: false }
  slots: []
  events: []
states: [idle, animating, empty]
keyboard: []
aria:
  attributes: [aria-hidden]
motion:
  - part: value
    property: [text]
    duration: base
    curve: ease-out cubic
    reduced: shows the final value at once
  - part: digit-column
    property: [translate]
    duration: base
    curve: smooth
    reduced: shows the final digits at once
footprint: { width: fluid }
strings: {}
depends_on: []
gate: [light, dark, 375px, keyboard, reduced-motion, axe, no-console-errors]
---

# Count

Shows `value` formatted with `Intl.NumberFormat`, using the locale from the plugin (`locale()`) and the options
in `format`. A value that is not a finite number (`null`, `NaN`) shows `placeholder`.

## When it animates

- Never on first render. The first value appears as it is.
- When `value` changes from one number to another. A change that arrives during an animation retargets it from
  the number on screen; it does not restart from the old value and never passes the new target.
- A change to or from `null` is immediate.

## Modes

- `countup`: the number runs through the values in between. Steps keep the number of decimals that the old and
  new values have, so an integer never shows decimals on the way.
- `odometer`: each digit is a column of 0 to 9 that slides to its digit. Separators and signs do not move.
  Columns are matched from the right, so the units digit stays the units digit when the number grows.

## Duration

`duration` is a token name: `base` reads `--transition-duration-base`. The admin's calm preset gives 200ms;
`[data-motion="expressive"]` gives 320ms.

## Accessibility

With `compact`, a number from one million up is shortened; the full number is read to assistive technology and
shown in the `title` and on focus or tap.

Assistive technology always gets the final formatted value, never the numbers in between and never the digit
columns. While a count-up runs, and always in `odometer` mode, the visible text is `aria-hidden` and a visually
hidden element holds the final value. An idle count-up is plain text with no hidden copy, so the value is read
and copied once.

The component is not a live region. Put it inside one when a change must be announced.

## Reduced motion

The final value shows at once in both modes.

## On site pages (Alpine and Blade)

The Blade component renders the final number on the server, and the `x-ispa-count` directive moves it. One rule
differs from the Vue component: a number that is below the fold when the page starts counts up from zero when it
scrolls into view. A number already on screen at the start does not count, because that would replace a value
the visitor is reading with zero. Under reduced motion nothing counts.

## Expressive

Under `data-motion="expressive"` the number waits at zero and counts up once, over 600ms, when it first scrolls into view (IntersectionObserver). It never counts again on later sightings, and never under reduced motion or without the switch. While it counts, the digits on screen are hidden from assistive technology and the final value is read from a visually hidden copy.
