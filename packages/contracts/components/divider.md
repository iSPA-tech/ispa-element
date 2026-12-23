---
id: divider
status: beta
summary: Line between sections, optionally with a short text in it, or a vertical line between inline items.
anatomy: [root, text]
api:
  props:
    type: { type: string, default: horizontal, values: [horizontal, vertical] }
    orientation: { type: string, default: center, values: [left, center, right] }
    dashed: { type: boolean, default: false }
  slots: [default]
  events: []
states: [idle]
keyboard: []
aria:
  role: separator
  attributes: [aria-orientation]
motion: []
footprint: { width: fluid }
strings: {}
depends_on: []
gate: [light, dark, 375px, keyboard, reduced-motion, axe, no-console-errors]
---

# Divider

A horizontal divider takes the full width with 24px above and below (16px when it
holds text). `orientation` puts the text at the left, the centre or the right. A vertical divider is an inline
line between items on one row.

A divider without text has `role="separator"`. One with text has no role: assistive technology does not read what is inside
a separator, so the text is plain content and the two lines beside it are drawing only.
