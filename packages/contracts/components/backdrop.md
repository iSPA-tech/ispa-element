---
id: backdrop
status: beta
summary: A decorative pattern behind a section, either a line grid, a dot grid or soft aurora colour, with an optional fade at the edges.
anatomy: [root, layer, pattern, beam, blob]
api:
  props:
    variant: { type: string, default: grid, values: [grid, dots, aurora] }
    fade: { type: string, default: radial, values: [none, bottom, radial] }
    color: { type: string, default: neutral, values: [primary, neutral] }
  slots: []
  events: []
states: []
keyboard: []
aria:
  attributes: [aria-hidden]
motion:
  - { part: beam, property: [translate], duration: 6s, curve: linear, reduced: static }
  - { part: blob, property: [translate, scale], duration: 18s, curve: ease-in-out, reduced: static }
footprint: { width: fluid, height: 'fills the positioned parent; adds no height of its own' }
strings: {}
depends_on: []
gate: [light, dark, 375px, keyboard, reduced-motion, axe, no-console-errors]
---

# Backdrop

Inspired by Lucian UX/UI Prompt #226 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#226

For the background of a hero or a section. The backdrop fills its parent, sits behind the content (`-z-10`), ignores
the pointer and is hidden from assistive technology (`aria-hidden="true"`). The parent supplies `relative isolate`:

```vue
<section class="relative isolate overflow-hidden px-6 py-24">
  <i-backdrop variant="grid" fade="radial" />
  <h1>...</h1>
</section>
```

- `variant`: `grid` draws thin lines every 48px, `dots` draws a dot every 20px, `aurora` draws three blurred blobs of
  colour. An unknown value is `grid`.
- `fade`: `radial` fades the pattern out toward the edges, `bottom` fades it out toward the bottom edge, `none` leaves
  it at full strength. An unknown value is `radial`.
- `color`: `neutral` uses the border colour, `primary` the brand colour. An unknown value is `neutral`.

The calm render is the still pattern. It is drawn with CSS only: no script, canvas or image.

## Expressive

Under `data-motion="expressive"` two thin beams travel along grid lines in 6 seconds, in a loop (`grid` only), and the
aurora blobs drift and swell over 18 seconds, back and forth. Both loops are ambient and never start under reduced
motion.
