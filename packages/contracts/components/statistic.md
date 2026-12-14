---
id: statistic
status: beta
summary: A number with a title, formatted for the locale, with an optional prefix and suffix.
anatomy: [root, title, value, prefix, suffix]
api:
  props:
    title: { type: string, default: '' }
    value: { type: number | string, default: 0 }
    precision: { type: number }
    prefix: { type: string, default: '' }
    suffix: { type: string, default: '' }
    valueStyle: { type: object }
  slots: [title, prefix, suffix]
  events: []
states: [idle, animating]
keyboard: []
aria:
  attributes: [aria-hidden]
motion:
  - part: value
    property: [text]
    duration: base
    curve: ease-out cubic
    reduced: shows the final value at once
footprint: { width: fluid }
strings: {}
depends_on: [count]
gate: [light, dark, 375px, keyboard, reduced-motion, axe, no-console-errors]
replaces:
  antd: a-statistic
  props: { title: title, value: value, precision: precision, prefix: prefix, suffix: suffix, valueStyle: valueStyle }
  slots: { title: title, prefix: prefix, suffix: suffix }
  unsupported: [formatter, decimalSeparator, groupSeparator, loading]
---

# Statistic

The ant-design `a-statistic`. For a dashboard figure with a trend, a meter or a link, use `i-stat-tile`.

- A numeric `value` is formatted with the plugin's locale; `precision` fixes the number of decimals. A value that
  is not a number is shown as it is.
- When the value changes, it counts to the new value (`i-count`), never on first render, and not under reduced
  motion.
- `prefix` and `suffix` are text beside the value; each has a slot for an icon or markup.
- `valueStyle` is a style object for the value, as in ant-design.

## Expressive

Under `data-motion="expressive"` the number waits at zero and counts up once, over 600ms, when it first scrolls into view (IntersectionObserver). It never counts again on later sightings, and never under reduced motion or without the switch. While it counts, the digits on screen are hidden from assistive technology and the final value is read from a visually hidden copy.
