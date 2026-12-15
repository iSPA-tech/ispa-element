---
id: usage-meter
status: beta
summary: One bar split into labelled parts that shows how much of a limit is used, with a legend and a plain-words warning when the limit is near or reached.
anatomy: [root, title, label, used, track, segment, legend, legend-item, swatch, status, status-icon]
api:
  props:
    segments: { type: array, default: [] }
    max: { type: number, default: 100 }
    unit: { type: string, default: '' }
    warnAt: { type: number, default: 0.8 }
    label: { type: string, default: '' }
    locale: { type: string, default: '' }
  slots: []
  events: []
states: [normal, warning, danger]
keyboard: []
aria:
  role: meter (the track)
  attributes: [aria-valuenow, aria-valuemin, aria-valuemax, aria-valuetext, aria-labelledby]
motion:
  - { part: segment, property: [scale], duration: slower, curve: --ease-smooth, reduced: static }
footprint: { width: fluid, height: 'about 24px for the title row, 8px for the track, then the legend and the status line' }
strings:
  ispa.usage-meter.used: '{used} of {max} used'
  ispa.usage-meter.warning: Almost at the limit
  ispa.usage-meter.full: Limit reached
depends_on: []
gate: [light, dark, 375px, keyboard, reduced-motion, axe, no-console-errors]
---

# Usage meter

Inspired by Lucian UX/UI Prompt #299 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#299

For a plan limit such as storage, seats or monthly emails. One track holds the parts side by side (photos, documents,
backups), the legend names each part with its value, and the title row says how much is used.

- `segments`: `[{ label, value, color? }]`, `color` one of `primary`, `info`, `success`, `warning`, `danger` and
  `neutral`. A segment without a colour follows the status: primary, then warning, then danger. A value that is not a
  positive number counts as 0.
- `max`: the limit. Each segment is as wide as its share of `max`. When the parts add up to more than `max`, or `max` is
  0, the bar is full and the widths are shares of the total, so it never runs past 100%.
- `unit`: written after the numbers ("12 GB of 50 GB used"). `locale` is the BCP 47 tag for the numbers; empty takes
  the app locale.
- `label`: the name of the meter, shown on the left of the title row.
- Status comes from the total: `normal`, `warning` from `warnAt` (a share of `max` from 0 to 1, default 0.8) and
  `danger` from the limit. Warning and danger add a line with an icon and words ("Almost at the limit", "Limit
  reached"), so the status never depends on colour alone.
- The track is a meter (`role="meter"`) named by the label, with the used amount (at most `max`) as its value and the
  used text, plus the status words, as its value text. The legend sits outside the meter so a screen reader still
  reads it.

## Expressive

Under `data-motion="expressive"` the segments grow from the start edge in 500ms when the meter first appears.
