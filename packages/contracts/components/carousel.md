---
id: carousel
status: beta
summary: A horizontal strip of slides that snap into place, with arrows, dots and an optional autoplay that can always be paused.
anatomy: [root, viewport, slide, arrow-previous, arrow-next, dots, pause-button]
api:
  props:
    label: { type: string, default: '' }
    modelValue: { type: number, default: 0 }
    perView: { type: number, default: 1, values: [1, 2, 3] }
    loop: { type: boolean, default: false }
    autoplay: { type: boolean, default: false }
    interval: { type: number, default: 5000 }
    arrows: { type: boolean, default: true }
    dots: { type: boolean, default: true }
    aspect: { type: string, default: '' }
  slots: [default]
  events: [update:modelValue, change]
states: [idle, hover, focus-visible, playing, paused, disabled]
keyboard:
  - { keys: [ArrowLeft, ArrowRight], action: previous or next slide }
  - { keys: [Home, End], action: first or last slide }
  - { keys: [Enter, Space], action: 'press the focused arrow, dot or pause button' }
aria:
  role: region
  attributes: [aria-roledescription, aria-label, aria-current, aria-live, aria-pressed]
motion:
  - { part: viewport, property: [scroll-position], duration: browser smooth scroll, curve: browser, reduced: instant jump }
  - { part: dot, property: [scale], duration: fast, curve: --ease-spring, reduced: swaps at once }
footprint: { width: fluid, height: 'the tallest slide, or the height set by aspect; slides never change it' }
strings:
  ispa.carousel.prev: Previous slide
  ispa.carousel.next: Next slide
  ispa.carousel.pause: Pause autoplay
  ispa.carousel.play: Start autoplay
  ispa.carousel.slide: 'Slide {n} of {total}'
  ispa.carousel.go: 'Go to slide {n}'
depends_on: [carousel-item]
gate: [light, dark, 375px, keyboard, reduced-motion, axe, no-console-errors]
---

# Carousel

A strip of slides built on native scroll-snap, so a swipe, a trackpad and the keyboard all work and the slides stay in
the page for search engines. Put a `carousel-item` around each slide.

- `perView`: slides in view. `1` fills the width; `2` is half the width from the small breakpoint; `3` is a third
  from the large one (half in between). Under the small breakpoint one slide shows.
- `modelValue` (the active slide, 0-based) works with `v-model`; `change` fires with the new index.
- `loop` wraps the arrows and Home/End at the ends. `arrows` and `dots` hide those controls.
- `autoplay` is off by default. When on, a pause button is always shown. The carousel stops while the pointer or
  focus is inside it and while the tab is hidden. It never starts under reduced motion, and when reduced motion is
  turned on after the start it holds the slide still until the setting is turned off. `interval` is in
  milliseconds. The strip is announced politely while autoplay is off and not at all while it runs.
- `aspect` (for example `16/9`) gives every slide that ratio, so the carousel does not jump while images load.
- With no slide, or one slide, no arrows, dots or pause button are drawn.
- The strip itself takes focus (Tab), and Left, Right, Home and End move between slides. Each slide is a group named
  "Slide n of N". The dots are buttons, and the current one has `aria-current="true"`.

## Expressive

Under `data-motion="expressive"` the current dot grows with a small spring (150ms).
