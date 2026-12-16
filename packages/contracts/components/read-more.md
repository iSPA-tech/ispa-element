---
id: read-more
status: beta
summary: A block of text cut to a number of lines, with a button that shows the rest and takes it back.
anatomy: [root, body, toggle]
api:
  props:
    lines: { type: number, default: 3 }
    moreLabel: { type: string, default: '' }
    lessLabel: { type: string, default: '' }
  slots: [default]
  events: []
states: [collapsed, expanded]
keyboard:
  - { keys: [Enter, Space], action: show the rest of the text or take it back }
aria:
  attributes: [aria-expanded, aria-controls]
motion: []
footprint: { width: fluid, height: 'the chosen number of lines, plus one row for the button until the text is measured' }
strings:
  ispa.read-more.more: Read more
  ispa.read-more.less: Show less
depends_on: []
gate: [light, dark, 375px, keyboard, reduced-motion, axe, no-console-errors]
---

# Read more

Inspired by Lucian UX/UI Prompt #235 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#235

For a description, a review or a biography that can be long. Put plain text in the default slot.

- `lines`: how many lines show while collapsed (default 3). The cut is made with `line-clamp`, so it ends in an
  ellipsis.
- `moreLabel` and `lessLabel`: the button text. They fall back to the strings `ispa.read-more.more` and
  `ispa.read-more.less`.
- The button is added only when the text is cut off. Text that fits in `lines` has no button and nothing else changes.
  It is measured again when the box changes size and when the web fonts have loaded, so a window resize or a late font
  adds or removes the button without a reload.
- The button has `aria-expanded` and `aria-controls` pointing at the text. Pressing it keeps the focus on the button.
- The server writes the text cut, with the row for the button already in place, and the button hidden. The row keeps its
  height until the script has measured, so the button appears without moving the text below it. Without JavaScript the
  Blade view shows the whole text, because it never has a button to open it with.
- The height jumps; it is not animated.
- Keep links and buttons out of the text: while it is cut, a link on a hidden line is still in the tab order.
