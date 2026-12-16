---
id: language-switch
status: beta
summary: The languages of a site as links, each in its own name, in a row or behind one button.
anatomy: [root, list, item, current, trigger, panel]
api:
  props:
    items: { type: array, default: [] }
    look: { type: string, default: list, values: [list, menu] }
    label: { type: string, default: '' }
  slots: []
  events: []
states: [closed, open]
keyboard:
  - { keys: [Enter, Space, ArrowDown], action: 'menu look, on the button: open the panel and move the focus to the first item' }
  - { keys: [ArrowDown, ArrowUp], action: 'menu look, in the panel: move to the next or previous item', wraps: true }
  - { keys: [Home, End], action: 'menu look, in the panel: move to the first or last item' }
  - { keys: [Escape], action: 'menu look: close the panel and return the focus to the button' }
aria:
  role: navigation
  attributes: [aria-label, aria-current, aria-haspopup, aria-expanded]
motion: []
footprint: { width: fluid, height: 'one row of 32px; the menu panel floats and adds nothing to the page height' }
strings:
  ispa.language-switch.label: Language
depends_on: [dropdown]
gate: [light, dark, 375px, keyboard, reduced-motion, axe, no-console-errors]
---

# Language switch

Inspired by Lucian UX/UI Prompt #448 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#448

For the header or the footer of a site that has more than one language. It shows each language's own name (`Tiếng Việt`,
`English`) and never a flag.

- `items`: `{ code, label, href, current? }`. `label` is the language's own name; `href` is the same page in that language.
- `label`: the name of the navigation. Falls back to the string `ispa.language-switch.label`.
- A `<nav>` holds a list of links. Each link has `hreflang` and `lang` set to its `code`, so a screen reader pronounces the
  name in its own language and search engines see the alternates.
- The current language is not a link: it is a bold `<span aria-current="true">`.
- `look="list"` (default): the languages in a row, separated by a thin divider, wrapping on a narrow screen. It needs no
  JavaScript.
- `look="menu"`: one button that shows the code of the current language (`VI`). Its accessible name is the label, a colon, the
  current language's name and the code ("VI, Language: Tiếng Việt"), so the visible code is part of the name. It opens a `dropdown` panel with the languages, with the menu
  keyboard of `menu`: the arrow keys move between the links, Escape closes the panel and returns the focus to the button.

## Expressive

The panel of the menu look takes the dropdown's expressive motion and look. The list look has none.
