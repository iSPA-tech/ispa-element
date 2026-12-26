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
---

# Tag

It is drawn with the element tokens. It has no margin of its own: the container sets the space between tags with `gap`.

## Colour

- State names use the status tokens: `success`, `processing` (info), `warning`, `error`, `default`.
- Palette names give a soft fill with coloured text: `magenta`, `red`, `volcano`, `orange`, `gold`, `yellow`,
  `lime`, `green`, `cyan`, `blue`, `geekblue`, `purple`, `pink`.
- An opaque colour as `#rgb`, `#rrggbb` or `rgb(r, g, b)` fills the tag, and the text is black or white, whichever reads
  better on that fill.
- `none` has no colours, for a class of the page: that class sets the background and the text, and the border when there is to be one.
- Anything else renders as `default`: an unknown name, a CSS colour name (`tomato`), `hsl()`, `oklch()`, and a colour with
  an alpha part, because the contrast of the text on it is not known. The value may come from data and ends up in a
  `style` attribute, so it goes through `cssColor` (core) first.

## Closing

With `closable`, the close button emits `close` and the tag disappears. Call `preventDefault()` on the event to
keep it, for example while a request runs. When the close button had the focus, the focus moves to the close button of the
next tag in the same parent, or of the previous one, so a keyboard user does not start again from the top of the page.

Use `i-badge` for a status pill with a dot; use `i-tag` for a plain label.

## Expressive

No expressive effect of its own: the close button colour transition follows the shorter preset durations under `data-motion="expressive"`.
