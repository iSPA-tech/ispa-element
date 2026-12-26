---
id: compare-slider
status: beta
summary: Two pictures of the same size laid over each other, with a handle the visitor drags or moves with the arrow keys to see the before and the after.
anatomy: [root, after, before, chip, divider, handle, range]
api:
  props:
    before: { type: object, default: null }
    after: { type: object, default: null }
    ratio: { type: string, default: '' }
    modelValue: { type: number, default: 50 }
    beforeLabel: { type: string, default: '' }
    afterLabel: { type: string, default: '' }
    label: { type: string, default: '' }
  slots: []
  events: [update:modelValue, change]
states: [focus-visible]
keyboard:
  - { keys: [ArrowLeft, ArrowRight, ArrowDown, ArrowUp], action: move the divider by 1% }
  - { keys: [PageDown, PageUp], action: move the divider by 10% }
  - { keys: [Home, End], action: move the divider to the left or right edge }
aria:
  role: slider (the native range input)
  attributes: [aria-label, aria-valuetext]
motion: []
footprint: { width: fluid, height: 'set by ratio; the box exists before the pictures arrive' }
strings:
  ispa.compare-slider.before: Before
  ispa.compare-slider.after: After
  ispa.compare-slider.label: Comparison position
  ispa.compare-slider.value: '{value}% {label}'
depends_on: []
gate: [light, dark, 375px, keyboard, reduced-motion, axe, no-console-errors]
---

# Compare slider

For a retouched photo, a redesign or a repair. Both pictures must have the same framing; each is drawn to fill the box.

- `before` and `after`: `{ src, alt }`. Give each its own `alt`, so a screen reader user knows what the two pictures
  show.
- **`ratio` is required** (for example `16/9`), for the same reason as on `image`: the box needs its size before the
  files arrive. Without it Vue warns in development and Blade throws an `InvalidArgumentException`. Both pictures are
  `loading="lazy"` with `decoding="async"`, and carry `width` and `height` taken from the ratio.
- `modelValue`: the position of the divider, 0 to 100 (default 50). A value outside the range is clamped; anything
  that is not a number is 50. Works with `v-model` in Vue; `change` is emitted when the visitor lets go.
- The divider position is the native range input laid over the whole box, invisible: dragging anywhere or using the
  keys comes from the browser, and a screen reader announces it as a slider named by `label` (default string
  `ispa.compare-slider.label`) with the value read as the share of the before picture ("50% Before").
- The "Before" and "After" chips come from `beforeLabel` and `afterLabel` (default strings). A chip fades when its
  side is almost covered.
- The box keeps left-to-right order in right-to-left pages: the before picture is always on the left.
- Without JavaScript the box is a static 50/50 split, and the range input is not shown.
