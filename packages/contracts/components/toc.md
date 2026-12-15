---
id: toc
status: beta
summary: A table of contents for a long page, real links to its headings with the one being read marked as you scroll.
anatomy: [root, title, toggle-button, list, link]
api:
  props:
    items: { type: array, default: [] }
    title: { type: string, default: '' }
    modelValue: { type: string, default: null }
  slots: []
  events: [update:modelValue]
states: [idle, hover, focus-visible, active, collapsed, expanded]
keyboard:
  - { keys: [Enter], action: go to the heading }
  - { keys: [Enter, Space], action: 'open or close the list on a narrow screen' }
aria:
  role: navigation
  attributes: [aria-label, aria-current, aria-expanded, aria-controls]
motion:
  - { part: link, property: [color], duration: fast, curve: --ease-standard, reduced: swaps at once }
footprint: { width: fluid, height: 'one line for each item; the marker never changes it' }
strings:
  ispa.toc.title: On this page
  ispa.toc.toggle: Show contents
depends_on: []
gate: [light, dark, 375px, keyboard, reduced-motion, axe, no-console-errors]
---

# Table of contents

Real links to the headings of a long page (articles, docs, policies), so it works without JavaScript and a link can
be shared.

- `items`: `{ id, label, level? }`. `id` is the `id` of the heading on the page; `level` is `2` (default) or `3`
  (indented one step).
- The heading being read is the last one above the reading line (the top 30% of the window); before any heading
  reaches the line it is the first. That link gets `aria-current="location"` and a stronger colour with a left marker.
  `modelValue` is that id, and `v-model` works.
- A click scrolls to the heading (instantly under reduced motion) and puts it in the address bar.
- On screens under 1024px the list sits behind a button (`aria-expanded`, `aria-controls`), closed at first; from
  1024px it is always shown. Making it stick to the side is the page's job: pass `class="sticky top-4"`.
- With no items nothing is drawn.

## Expressive

Under `data-motion="expressive"` the colour of the active link eases in over 150ms.
