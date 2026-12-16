---
id: announcement-pill
status: beta
summary: A small rounded link with a short "New" chip and one line of text, for a release note or an announcement above a page headline.
anatomy: [root, badge, text, arrow, sheen]
api:
  props:
    href: { type: string }
    badge: { type: string, default: '' }
    tone: { type: string, default: primary, values: [primary, neutral] }
  slots: [default]
  events: []
states: [idle, hover, focus-visible, active]
keyboard: []
aria:
  attributes: [aria-hidden]
motion:
  - { part: arrow, property: [translate], duration: fast, curve: --ease-standard, reduced: changes at once }
  - { part: sheen, property: [translate], duration: 1.2s, curve: --ease-smooth, reduced: not shown }
footprint: { width: fluid, height: '32px, one line; as wide as its content and never wider than the container' }
strings: {}
depends_on: []
gate: [light, dark, 375px, keyboard, reduced-motion, axe, no-console-errors]
---

# Announcement pill

Inspired by Lucian UX/UI Prompt #414 and #252 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#414

Put it above a hero headline: `<i-announcement-pill href="/releases/2026-12" badge="New">Element 2026.12 is out</i-announcement-pill>`.

- `href` is required; the pill is one `<a>`.
- `badge` is a short chip such as "New". Without it the pill is the text and the arrow.
- `tone`: `primary` (tinted brand colour) or `neutral` (surface and border).
- The text stays on one line and is cut with an ellipsis when the container is narrow (320px). The full text is put in `title`
  only while it is cut.
- On hover and keyboard focus the arrow moves 2px forward; in right-to-left pages the arrow points the other way and moves
  the other way.

## Expressive

Under `data-motion="expressive"` a light sheen crosses the pill twice (1.2s each) when the pill first shows, then stops
for good. It is not a loop, so it needs no pause control. Calm and reduced motion: no sheen.
