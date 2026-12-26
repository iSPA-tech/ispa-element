---
id: stat-tile
status: beta
summary: Dashboard figure with a sentence-case label, a value with a muted unit, and an optional trend pill, meter, badge and small chart.
anatomy: [root, dot, label, skeleton, value, unit, suffix, delta, spark, meter, badge, description]
api:
  props:
    label: { type: string, default: '' }
    description: { type: string, default: '' }
    as: { type: string, default: '', values: ['', button] }
    value: { type: number | string, default: 0 }
    delta: { type: number, default: null }
    previous: { type: number, default: null }
    reverse: { type: boolean, default: false }
    format: { type: string, default: number, values: [number, currency, percent] }
    fractionDigits: { type: number, default: 0 }
    currency: { type: string, default: VND }
    compact: { type: boolean, default: true }
    to: { type: object | string, default: null }
    suffix: { type: string, default: '' }
    meter: { type: number, default: null }
    badge: { type: string, default: '' }
    tone: { type: string, default: default, values: [default, success, warning, danger, info, processing, error] }
    loading: { type: boolean, default: false }
    spark: { type: array, default: null }
    sparkSlot: { type: number, default: 1, values: [1, 2, 3, 4, 5] }
    valueTone: { type: string, default: '', values: ['', success, warning, danger] }
  slots: [description]
  events: []
states: [idle, hover, focus-visible, loading, counting]
keyboard:
  - { keys: [Enter, Space], action: activate the tile when it is a button }
  - { keys: [Enter], action: follow the link when the tile has a target }
aria:
  attributes: [aria-busy, aria-hidden]
motion:
  - part: value
    property: [text]
    duration: slow
    curve: ease-out cubic
    reduced: shows the new value at once
  - part: root
    property: [background-color]
    duration: 150ms
    curve: cubic-bezier(0.4, 0, 0.2, 1)
    reduced: changes at once
  - part: skeleton
    property: [opacity]
    duration: 2s
    curve: cubic-bezier(0.4, 0, 0.6, 1)
    reduced: static block, no pulse
footprint: { width: fluid, min_width: '0' }
strings: {}
depends_on: [icon, chart]
gate: [light, dark, 375px, keyboard, reduced-motion, axe, no-console-errors]
---

# Stat tile

Neutral by default. Colour appears only when the figure needs attention: a dot beside the label for `warning`
and `danger`, the badge chip, the meter fill, and `valueTone` on the value itself. A zero value never gets the
dot or the value colour.

## Root element

| Condition | Element |
|---|---|
| `to` set, plugin option `router: true`, vue-router installed | `RouterLink` |
| `to` set otherwise | `<a>`; `href` is `to` when `to` is a string that does not run code (`javascript:`) |
| `as="button"`, or a click listener is attached | `<button type="button">` |
| otherwise | `<div>` |

## Value

- Numbers are formatted with the locale from the plugin (`locale()`).
- `format="currency"` uses `currency`; `format="percent"` shows at most one decimal and a `%` unit.
- `fractionDigits` applies to plain numbers only.
- With `compact`, values from one million up use compact notation, and the `title` holds the full value.
- A currency symbol or `%` is split off as a muted unit, in front of the figure when the locale writes it there.
- `tone` `error` is read as `danger` and `processing` as `info`. A tile that is a link or a button shows a chevron.
- A non-numeric string is shown as it is.

## Count-up

The value counts to a new number when it changes (duration token `slow`). It does not count on first render,
while loading, for non-numeric values, or under reduced motion. During the count the visible value is
`aria-hidden` and a visually hidden element holds the final text.

## Trend

`delta` is the change in percent. Without it, the change is derived from `previous` when `previous` is above
zero and there is a value. It is rounded to one decimal first, so a change that reads 0% is neutral. `reverse` marks an increase as bad; the arrow still shows the real direction. The pill uses the icons
`arrow-up` and `arrow-down`, which the application must register.

## Small chart

`spark` draws only when a point is above zero, through the `IChart` component the application registered
(the plugin registers it). Without `IChart` no chart is drawn. `sparkSlot` picks the chart colour slot.

## In a strip

Inside `i-stat-strip` the tile drops its own border and radius and draws hairlines on its right and bottom edge.

## Expressive

Under `data-motion="expressive"` the figure counts up once from zero when the tile first scrolls into view (600ms). The final value stays available to screen readers during the count. A later change of value counts as before.
