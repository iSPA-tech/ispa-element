---
id: tag
status: beta
summary: Small label for a category or a state, in a preset or a custom colour, with an optional close button.
anatomy: [root, icon, label, close]
api:
  props:
    color: { type: string, default: default }
    closable: { type: boolean, default: false }
    bordered: { type: boolean, default: true }
  slots: [default, icon]
  events: [close]
states: [idle, hover, focus-visible, closed]
keyboard:
  - { keys: [Enter, Space], action: close the tag with its close button }
aria:
  attributes: [aria-label]
motion:
  - part: close
    property: [background-color]
    duration: fast
    curve: standard
    reduced: changes at once
footprint: { width: fixed, height: 22px }
strings:
  ispa.tag.close: Close
depends_on: []
gate: [light, dark, 375px, keyboard, reduced-motion, axe, no-console-errors]
replaces:
  antd: a-tag
  props: { color: color, closable: closable, bordered: bordered, title: title }
  events: { close: close }
  slots: { icon: icon }
  unsupported: [size, icon, closeIcon]
---

# Tag

The ant-design `a-tag`, on the element tokens. It keeps the 8px gap after itself that pages rely on.

## Colour

- State names use the status tokens: `success`, `processing` (info), `warning`, `error`, `default`.
- Palette names give a soft fill with coloured text: `magenta`, `red`, `volcano`, `orange`, `gold`, `yellow`,
  `lime`, `green`, `cyan`, `blue`, `geekblue`, `purple`, `pink`.
- Any other value is a CSS colour (`#1e3a8a`, `rgb(...)`): the tag is filled with it, and the text is black or
  white, whichever reads better on that fill. A value that is not a hex or rgb colour gets white text.
- An unknown name that is not a colour renders as `default`.

## Closing

With `closable`, the close button emits `close` and the tag disappears. Call `preventDefault()` on the event to
keep it, for example while a request runs.

Use `i-badge` for a status pill with a dot; use `i-tag` where the admin used `a-tag`.

## Expressive

No expressive effect of its own: the close button colour transition follows the shorter preset durations under `data-motion="expressive"`.
