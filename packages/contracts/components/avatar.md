---
id: avatar
status: beta
summary: Round or square picture of a person or an account, with a text or icon in its place when there is no picture.
anatomy: [root, image, fallback]
api:
  props:
    src: { type: string, default: '' }
    alt: { type: string, default: '' }
    size: { type: string | number, default: default, values: [small, default, large] }
    shape: { type: string, default: circle, values: [circle, square] }
  slots: [default]
  events: [error]
states: [image, fallback]
keyboard: []
aria:
  role: img
  attributes: [aria-label]
motion: []
footprint: { width: fixed, height: '32px default, 24px small, 40px large, or the number of pixels' }
strings: {}
depends_on: []
gate: [light, dark, 375px, reduced-motion, axe, no-console-errors]
replaces:
  antd: a-avatar
  props: { src: src, alt: alt, size: size, shape: shape }
  events: { error: error }
  slots: { default: default }
  unsupported: [icon, gap, crossOrigin, srcset, draggable, loadError]
---

# Avatar

The ant-design `a-avatar`. With a `src` it draws the picture; if the picture cannot load, or there is no `src`, it
draws the default slot (initials, a short text) or, with no slot, a person icon.

- `size`: `small` 24px, `default` 32px, `large` 40px, or a number of pixels (`72`). The text in the slot scales with it.
- `shape`: `circle` or `square` (square has a rounded corner).
- A picture is described by `alt`. Without a picture the avatar is an image with that `alt` as its label, so a screen
  reader hears the name rather than the initials; with no `alt` the slot text is read.
- `error` is emitted when the picture fails to load.

## Expressive

No expressive effect of its own.
