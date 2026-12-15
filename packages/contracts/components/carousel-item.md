---
id: carousel-item
status: beta
summary: One slide of a carousel, a group named by its place in the strip.
anatomy: [root]
api:
  props: {}
  slots: [default]
  events: []
states: [idle]
keyboard: []
aria:
  role: group
  attributes: [aria-roledescription, aria-label]
motion: []
footprint: { width: fluid, min_width: 'the carousel width divided by perView', height: 'its content, or the ratio set by the carousel aspect' }
strings: {}
depends_on: []
gate: [light, dark, 375px, reduced-motion, axe, no-console-errors]
---

# Carousel item

A slide. Only the first slide of a page should be an image the browser loads at once; the others can stay lazy.

The carousel gives each slide its width, its snap position and its name ("Slide 2 of 5"); the item draws no box of its
own.

## Expressive

No expressive effect of its own.
