---
id: timeline
status: beta
summary: Vertical list of events in order, each with a coloured dot on a line.
anatomy: [root, line-fill]
api:
  props:
    mode: { type: string, default: left, values: [left] }
    progress: { type: boolean, default: false }
  slots: [default]
  events: []
states: [idle, lit]
keyboard: []
aria:
  role: list
  attributes: []
motion:
  - part: line-fill
    property: [scale]
    duration: scroll
    curve: linear
    reduced: every item lit and the line full
  - part: dot
    property: [background-color]
    duration: base
    curve: standard
    reduced: changes at once
footprint: { width: fluid }
strings: {}
depends_on: [timeline-item]
gate: [light, dark, 375px, reduced-motion, axe, no-console-errors]
---

# Timeline

With the dot and the line on the left (`mode="left"`, the only layout the admin uses).
Put `i-timeline-item` elements inside it. `alternate` and `right` layouts, `pending`, `reverse` and `items` are not
supported. The list carries `role="list"` in the markup, because Safari drops the list role of a list without markers.

A timeline may sit inside an item of another one; each keeps its own lines, colours and states. In Blade the setting
`progress` reaches every item below it, so a plain timeline inside a timeline with `progress` says `:progress="false"`.

## Progress

Inspired by Lucian UX/UI Prompt #370 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#370

With `progress` the line fills as the page is read. A fill in the brand colour grows down each line (`scale`, set
directly from the scroll position, with no transition), and an item is `lit` once its dot has passed the middle of the
viewport and `idle` before that (over the last half-screen of the page the line moves down to the bottom of the viewport, so the last item always lights). Inside a panel that scrolls (the main area of an admin page), the visible part of that
panel takes the place of the viewport and its end the place of the end of the page. A lit dot takes the brand colour and an idle one is grey. Each `i-timeline-item`
carries its state as `data-state`. With `progress` the dot colours follow this progress, so the `color` of the items is
not used.

The fill and the states are driven by the scroll only under `data-motion="expressive"` and not under reduced motion.
Both are followed while the page is open: when either turns the motion off, every item goes back to `lit` and full. The
states are also worked out again when items are added and when the layout above the list changes, not only on a scroll.
Without the motion switch, under reduced motion and without JavaScript every item is `lit` and every line is full, so
nothing is hidden. Without `progress` the timeline renders exactly as before.

## Expressive

With `progress` the fill and the lit states follow the scroll, as described above. Without `progress` there is no expressive effect of its own.
