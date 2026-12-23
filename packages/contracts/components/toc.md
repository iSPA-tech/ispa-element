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
    layout: { type: string, default: list, values: [list, chips] }
    sticky: { type: boolean, default: false }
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
- A click scrolls to the heading (instantly under reduced motion), puts it in the address bar (the router's
  `history.state` is kept) and moves the focus to the heading, as the browser's own link does, so the next Tab goes on inside
  the section. The heading gets `tabindex="-1"` for that when it cannot take the focus by itself.
- On screens under 1024px the list sits behind a button (`aria-expanded`, `aria-controls`), closed at first; from
  1024px it is always shown. Making it stick to the side is the page's job: pass `class="sticky top-4"`.
- With no items nothing is drawn.

## Chips

Inspired by Lucian UX/UI Prompt #242 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#242

`layout="chips"` draws the same links as one horizontal row of chips, for a short page or a strip above an article.

- The row scrolls sideways (`overflow-x-auto`) with its scrollbar hidden. The links are still reached with Tab, and a
  focus ring that is drawn inside the chip is never cut off by the row.
- The chip being read has `aria-current="location"` and the brand colours. It is scrolled into view inside the row only,
  never the page (smoothly, or at once under reduced motion), so a row that is off screen does not pull the page.
- The narrow-screen button and the title line of the list do not apply: the row is always shown, and the name is the
  `aria-label` of the navigation.
- `sticky` keeps the row at the top of the window. Give the headings `scroll-mt-*` so a link does not stop under it.
- `items`, `level` and `v-model` work as in the list; a `level` of 3 is drawn like any other chip.

## Expressive

Under `data-motion="expressive"` the colour of the active link eases in over 150ms, in both layouts.
