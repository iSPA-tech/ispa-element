---
id: spin
status: beta
summary: Loading ring, alone or over a block of content that is being loaded.
anatomy: [root, content, overlay, indicator, tip]
api:
  props:
    spinning: { type: boolean, default: true }
    tip: { type: string, default: '' }
    size: { type: string, default: default, values: [small, default, large] }
    indicator: { type: object }
  slots: [default, indicator]
  events: []
states: [spinning, idle]
keyboard: []
aria:
  role: status
  attributes: [aria-busy, aria-live]
motion:
  - part: indicator
    property: [rotate]
    duration: 1s
    curve: linear
    reduced: the ring stands still
  - part: content
    property: [opacity]
    duration: base
    curve: standard
    reduced: changes at once
footprint: { width: fluid }
strings:
  ispa.spin.loading: Loading
depends_on: []
gate: [light, dark, 375px, keyboard, reduced-motion, axe, no-console-errors]
---

# Spin

A loading spinner.

- Alone: a ring, with `tip` under it when given.
- Around content (default slot): while `spinning`, the content is dimmed and cannot be used (`inert`), and the
  ring sits in its centre. When `spinning` is false only the content shows. In Vue the control that had the focus gets it
  back when loading ends, unless the person has moved on.
- `indicator` (a VNode, or the `indicator` slot) replaces the ring.

A screen reader is told "Loading" (the string `ispa.spin.loading`, or `tip`) once, politely. Under reduced
motion the ring does not turn.

## Flutter

Over content a ring with a `tip` stands on a small surface of its own, so that the tip can be read over text.
