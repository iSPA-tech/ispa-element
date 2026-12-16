---
id: text-effect
status: beta
summary: A headline or sentence whose words enter with a mask, a stagger, a sweeping highlight or a rotating keyword, while the full text stays in the page for readers, search engines and visitors without JavaScript.
anatomy: [root, line, word, mark, rotating-word, list, control, annotation]
api:
  props:
    text: { type: string, default: '' }
    effect: { type: string, default: words, values: [mask, words, highlight, rotate, annotate] }
    as: { type: string, default: span }
    words: { type: array, default: [] }
    autoplay: { type: boolean, default: false }
    interval: { type: number, default: 2400 }
    mark: { type: string, default: underline, values: [underline, circle, box, highlight] }
    color: { type: string, default: primary, values: [primary, warning, danger] }
  slots: []
  events: []
states: [idle, pending, revealed, paused]
keyboard:
  - { keys: [Enter, Space], action: pause or resume the rotating keyword (the control exists only with autoplay) }
aria:
  attributes: [aria-hidden, aria-pressed]
motion:
  - { part: line, property: [translate], duration: slower, curve: --ease-smooth, reduced: final position }
  - { part: word, property: [translate, opacity], duration: slow, curve: --ease-smooth, stagger: '60ms per word, up to 12 words', reduced: final position }
  - { part: mark, property: [scale], duration: slower, curve: --ease-smooth, reduced: final position }
  - { part: annotation, property: [clip-path], duration: 600ms, curve: --ease-smooth, reduced: drawn at once }
  - { part: rotating-word, property: [translate, opacity], duration: 240ms, curve: --ease-smooth, reduced: swaps at once }
footprint: { width: fluid, height: 'the height of the text; the effect never changes it' }
strings:
  ispa.text-effect.pause: Pause the rotating word
depends_on: []
gate: [light, dark, 375px, keyboard, reduced-motion, axe, no-console-errors]
---

# Text effect

Use it on a headline or a short sentence that should arrive with some life. It is the part of Element most likely to
hurt a page, so these rules are the contract:

- **The text is real text.** `text` is rendered as ordinary text nodes in the server HTML. It is readable without
  JavaScript, indexed by search engines and read in order by screen readers. Nothing in the markup is `opacity-0`.
- **The first screen is never hidden.** An element already on screen when the page starts (usually the LCP headline)
  is shown at once; only an element that starts below the fold waits (`data-reveal="pending"`) and then plays when it
  scrolls into view. With the layer off (`data-motion` not `expressive`), or with reduced motion, the effect does
  nothing and the text is plain.
- Put the component inside the heading: `<h1><i-text-effect text="..." /></h1>`. `as` changes the tag of the root
  (default `span`).

Effects:

- `words` (default): every word rises 8px and fades in, 60ms apart (the first 12 words; later words arrive with the
  twelfth).
- `mask`: every line (split `text` on a line break) rises out of a clipped box.
- `highlight`: the text is marked and a band of `primary-soft` sweeps in behind it. Without the layer the band is
  simply there.
- `rotate`: `text` holds the sentence with the token `{word}` where the keyword goes (without the token the keyword
  follows the text) and `words` holds the keywords. The first keyword is in the server HTML. Rotation is **off by
  default**; with `autoplay` the keyword changes every `interval` ms and a pause button is always shown (WCAG 2.2.2).
  While it rotates, the changing word is hidden from assistive technology and a visually hidden list of all keywords is
  read instead. Rotation never runs under reduced motion and stops while the page is in the background.

- `annotate`: `text` is drawn over with a hand-made mark (`mark`: `underline`, `circle`, `box` or `highlight`, in the
  colour `color`: `primary`, `warning` or `danger`). The text stays a plain text node; the mark is a decorative `svg`
  after it with a stroke that keeps its width when stretched. `highlight` is a filled band behind the text. Use it on a
  short phrase: on a phrase that wraps the mark follows the box around all its lines.

Inspired by Lucian UX/UI Prompt #392 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#392

Scrambled or glitching text is not offered: it is unreadable to screen readers and to search engines.

## Expressive

All motion on this component belongs to the expressive layer: with `data-motion` off the markup is plain text (and, for
`highlight`, a static band). Only `translate`, `opacity` and `scale` move, with one exception: the `annotate` marks are drawn left to right by opening a
`clip-path` over 600ms when the element is revealed (a paint property, so nothing in the layout moves). Without the
layer, and under reduced motion, the mark is drawn at once.
