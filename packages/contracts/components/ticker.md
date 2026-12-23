---
id: ticker
status: beta
summary: One line of short news items that scrolls slowly and always has a pause button, or a strip that scrolls by hand when the visitor asks for less motion.
anatomy: [root, title, viewport, track, copy, item, meta, pause-button]
api:
  props:
    items: { type: array, default: [] }
    title: { type: string, default: '' }
    autoplay: { type: boolean, default: true }
    speed: { type: number, default: 60 }
    duration: { type: number, default: 0 }
    pauseOnHover: { type: boolean, default: true }
  slots: []
  events: []
states: [playing, paused]
keyboard:
  - { keys: [Enter, Space], action: 'on the pause button: pause or play the loop' }
  - { keys: [Tab], action: 'move through the links once each; focus on a link pauses the loop' }
aria:
  role: region
  attributes: [aria-label, aria-hidden]
motion:
  - { part: track, property: [translate], duration: 'var(--marquee-duration): one copy width at `speed` (60px a second) by default, or `duration` seconds', curve: linear, reduced: 'no loop; the line scrolls sideways by hand' }
footprint: { width: fluid, height: 'one text line; the loop never changes it' }
strings:
  ispa.ticker.label: Latest news
  ispa.ticker.pause: Pause
  ispa.ticker.play: Play
depends_on: []
gate: [light, dark, 375px, keyboard, reduced-motion, axe, no-console-errors]
---

# Ticker

Inspired by Lucian UX/UI Prompt #322 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#322

The news line of a top bar: a dated headline or two on one row, replacing the obsolete `<marquee>` element.

- `items`: `{ label, href?, meta? }`. `meta` is a short muted prefix such as a date. An item with `href` is a link. Blade also
  takes the items as the default slot: one element for each item, a link or a `<span>`.
- `title`: a chip at the start, for example "Tin mới". It also names the region. With no `title` the region is named by
  the string `ispa.ticker.label`.
- `autoplay` (default on) starts the loop. Items are separated by a small dot.
- `speed` is the pixels a second the line moves (default 60, about the pace of the old `<marquee>`). The script measures
  one copy and sets the loop to last as long as that copy takes to pass, again when its width changes, so a line of
  twenty items moves no faster than a line of three. `duration` (seconds one loop takes) replaces that measure when it
  is above 0.
- The track is written twice, as in `logo-marquee`. The second copy is added by the script, is `aria-hidden` and
  `inert`, so a screen reader and the Tab key meet each item once. The server HTML holds the first copy only, on one
  line that scrolls by hand and takes focus; it is clipped and leaves the tab order when the loop starts.
- Items may arrive after mount: the loop starts when the first one does. Whenever the line does not loop it scrolls by
  hand.
- An item `href` with a scheme that runs code (`javascript:`, `vbscript:`, `data:`) is not written as a link.
- A pause button is shown while the loop runs. The loop also stops while the pointer is over the line
  (`pauseOnHover`, default on), while focus is on one of its links and while the document is hidden.
- Under reduced motion there is no loop, no second copy and no pause button: the line is a strip of the same height
  that scrolls sideways by hand (it takes focus with Tab so the keyboard can scroll it). With `autoplay` off it is
  that strip as well.

## Expressive

No change: the loop is the motion, and it is controlled by `autoplay`, not by the expressive preset.
