---
id: reading-progress
status: beta
summary: A thin bar fixed to the top or bottom of the window that fills as the visitor reads down the page or through one article.
anatomy: [root, bar]
api:
  props:
    target: { type: string, default: '' }
    position: { type: string, default: top, values: [top, bottom] }
    color: { type: string, default: primary, values: [primary, info, success, warning, danger] }
  slots: []
  events: []
states: []
keyboard: []
aria:
  attributes: [aria-hidden]
motion: []
footprint: { width: fluid, height: 4px }
strings: {}
depends_on: []
gate: [light, dark, 375px, keyboard, reduced-motion, axe, no-console-errors]
---

# Reading progress

Inspired by Lucian UX/UI Prompt #058 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#058

For long articles and documents. The bar is decorative and hidden from assistive technology (`aria-hidden="true"`):
the scrollbar already tells the position, and a live progress bar would only add noise.

- `target`: a CSS selector for the article. The bar then runs from the moment the top of the article reaches the top of
  the window until its bottom reaches the bottom of the window. Empty (default), or a selector that matches nothing,
  measures the whole page.
- `position`: `top` (default) or `bottom` of the window.
- `color`: `primary` (default), `info`, `success`, `warning` or `danger`.
- The bar fills from the start side of the reading direction, so it follows right-to-left. It follows the scroll
  directly, with no easing.
- A page or article that cannot scroll shows an empty bar. Without JavaScript the bar is empty too.
