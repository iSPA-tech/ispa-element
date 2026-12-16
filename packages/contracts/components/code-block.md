---
id: code-block
status: beta
summary: A block of code with a copy button, or several blocks as tabs (npm, pnpm, yarn) that keep the height of the tallest, so nothing below moves when the tab changes.
anatomy: [root, header, tablist, tab, language, copy-button, panels, panel, code]
api:
  props:
    code: { type: string, default: '' }
    items: { type: array, default: [] }
    language: { type: string, default: '' }
    group: { type: string, default: '' }
    copy: { type: boolean, default: true }
    wrap: { type: boolean, default: false }
  slots: []
  events: []
states: [idle, hover, focus-visible, selected]
keyboard:
  - { keys: [ArrowRight, ArrowDown], action: choose the next tab and move the focus to it, wraps: true }
  - { keys: [ArrowLeft, ArrowUp], action: choose the previous tab and move the focus to it, wraps: true }
  - { keys: [Home], action: choose the first tab }
  - { keys: [End], action: choose the last tab }
  - { keys: [Tab], action: 'enter the tab bar on the chosen tab, then move on to the copy button and the code, which scrolls with the arrow keys' }
  - { keys: [Enter, Space], action: press the copy button }
aria:
  role: tablist
  item_role: tab
  attributes: [aria-selected, aria-controls, aria-labelledby, aria-hidden, aria-label]
motion: []
footprint: { width: fluid, height: 'header 40px (none without tabs, language or copy button), then the tallest panel plus 16px above and below; the same for every tab' }
strings:
  ispa.code-block.label: Code
depends_on: [copy-button]
gate: [light, dark, 375px, keyboard, reduced-motion, axe, no-console-errors]
---

# Code block

Inspired by Lucian UX/UI Prompt #272 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#272

For install commands and short samples on a public page.

- `code`: one block. `items`: a list of `{ label, code }`, shown as tabs; when `items` is set it wins over `code`.
- `language`: a short label (`bash`) in the header. With tabs it is the name of the tab bar; without a language the bar is named by the string `ispa.code-block.label`.
- `copy` (default on): a `copy-button` at the end of the header that copies the code of the tab that is shown.
- `wrap` (default off): long lines scroll sideways inside the block. With `wrap` they break instead.
- The code is text. It is never read as HTML, so `<` and `&` in a sample are shown as typed.
- There is no syntax highlighting. A site that wants it fills the slot of a panel with its own highlighted markup:
  Vue slot `panel-0`, `panel-1`, and so on; Blade `<x-slot:panel-0>`. The copy button still copies the `code` of the item.

## Tabs

The tab that is chosen first is the first one, in the server HTML too. Arrow keys, Home and End choose a tab as they
move the focus; a click chooses it. All panels sit in one grid cell, and the panels that are not shown are `invisible`, `inert` and
`aria-hidden`, so the block always has the height of its tallest panel. Choosing a tab, or restoring the stored one on
load, moves nothing below it.

## Group

Blocks with the same `group` share the tab on the page and in the browser. The choice is stored under the
`localStorage` key `ispa.code-block.<group>` as the label of the tab. After the page loads the block chooses the stored
label if one of its tabs has it; when another tab or window changes the key, the block follows. A tab change raises the
window event `ispa-code-block-group` with `{ group, label }`, and the other blocks of that group choose the tab with
the same label. Blocked storage is ignored: the choice then holds for the blocks on the page and is gone after a reload.

## Expressive

No motion. A tab change is shown at once.
