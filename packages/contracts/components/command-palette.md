---
id: command-palette
status: beta
summary: A search box in a dialog that finds a page or an action as you type and runs it with the keyboard.
anatomy: [root, dialog, input, listbox, group, option, empty]
api:
  props:
    modelValue: { type: boolean, default: false }
    items: { type: array, default: [] }
    placeholder: { type: string, default: '' }
    hotkey: { type: string, default: mod+k }
    label: { type: string, default: '' }
  slots: []
  events: [update:modelValue, select]
states: [closed, open, empty, active-option, hover, focus-visible]
keyboard:
  - { keys: ['Ctrl+K', 'Cmd+K'], action: open or close the palette (the `hotkey`) }
  - { keys: [ArrowDown, ArrowUp], action: 'move the active result, wrapping at the ends' }
  - { keys: [Home, End], action: first or last result }
  - { keys: [Enter], action: 'run the active result: emit select, close, and go to its href' }
  - { keys: [Escape], action: close and give the focus back }
aria:
  role: 'dialog, combobox, listbox, group, option'
  attributes: [aria-label, aria-expanded, aria-controls, aria-activedescendant, aria-selected]
motion:
  - { part: dialog, property: [scale, opacity], duration: fast, curve: --ease-smooth, reduced: appears at once }
footprint: { width: fixed, min_width: 'the window width minus 2rem, up to 36rem', height: 'up to 60% of the window; the list scrolls' }
strings:
  ispa.command-palette.placeholder: Type a command or search
  ispa.command-palette.empty: No results
  ispa.command-palette.label: Command palette
depends_on: []
gate: [light, dark, 375px, keyboard, reduced-motion, axe, no-console-errors]
---

# Command palette

A dialog with one search box. Typing narrows a list of pages and actions; the arrow keys move through it and Enter
runs the active result.

- `items` are `{ id, label, group?, hint?, icon?, href?, keywords? }`. Results with a `group` appear under that
  group's name, groups in the order they first appear. A result with an `href` is also opened as a link when it is
  chosen; every chosen result raises `select` with the item. With the plugin option `router` on, a result whose `href` is a path of this application is a router link.
  Keys typed while an input method composes are left to it. An `href` that runs code (`javascript:`, `vbscript:`, `data:`)
  is not followed.
- Search ignores case and accents, and treats `đ` as `d`, so `dao` finds "Đào tạo". Every word you type must match.
  Order: a label that starts with the word, then a word inside the label, then anywhere in the label, then a keyword.
- `hotkey` (default `mod+k`: Ctrl or Cmd plus K) opens and closes it from anywhere on the page. An empty string
  turns the hotkey off, and the page opens it with `modelValue` (Vue) or the `open` prop and a button. A hotkey
  without a modifier key is ignored while the person is typing in a field.
- It is a native `<dialog>` opened with `showModal()`: the page behind is inert and the scroll is locked. The
  search box has focus on open. Escape and a press on the dark area close it and give the focus back to what had it. Opened
  over a modal, Escape closes the palette only.
- The search box is a `combobox`; the list is a `listbox`, and `aria-activedescendant` names the active result, so the
  focus never leaves the search box. The active result is kept in view while the list scrolls.
- No result shows "No results" instead of the list.
- `modelValue` (Vue `v-model`, Blade `open`) is whether it is open.

## Expressive

Under `data-motion="expressive"` the dialog scales from 98% to 100% and fades in over 150ms.
