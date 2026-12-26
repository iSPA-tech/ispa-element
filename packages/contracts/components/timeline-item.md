---
id: timeline-item
status: beta
summary: One event of a timeline, with its dot in a state or palette colour and its content beside the dot.
anatomy: [root, dot, line, line-fill, content]
api:
  props:
    color: { type: string, default: blue }
    label: { type: string, default: '' }
    icon: { type: string, default: '' }
  slots: [default]
  events: []
states: [idle, lit]
keyboard: []
aria:
  role: listitem
  attributes: []
motion: []
footprint: { width: fluid, min_width: 'the dot and 24px of space for the line' }
strings: {}
depends_on: [icon]
gate: [light, dark, 375px, reduced-motion, axe, no-console-errors]
---

# Timeline item

The line runs down from the dot to the next item and is left out after the last one.

- `color`: `blue` (default), `green`, `red`, `gray`, or a state name (`success`, `error`, `warning`, `processing`).
  A hex colour (3, 4, 6 or 8 digits) or an `rgb()`/`rgba()` of plain numbers fills the dot. Anything else draws the default:
  the value may come from data and ends up in a `style` attribute, so it goes through `cssColor` (core) first.
- The dot is decoration: the item's text carries the meaning, so a colour never stands alone.

## Expressive

No expressive effect of its own.

Inside a timeline with `progress` the item carries `data-state` (`lit` or `idle`) and its line has a fill; see the timeline.
