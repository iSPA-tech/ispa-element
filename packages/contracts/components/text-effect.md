---
id: text-effect
status: beta
summary: A headline or sentence whose words enter with a mask, a stagger, a sweeping highlight or a rotating keyword, while the full text stays in the page for readers, search engines and visitors without JavaScript.
anatomy: [root, line, word, mark, rotating-word, list, control, annotation, text, ring]
api:
  props:
    text: { type: string, default: '' }
    effect: { type: string, default: words, values: [mask, words, highlight, rotate, annotate, circle] }
    as: { type: string, default: span }
    words: { type: array, default: [] }
    autoplay: { type: boolean, default: false }
    interval: { type: number, default: 2400 }
    mark: { type: string, default: underline, values: [underline, circle, box, highlight] }
    color: { type: string, default: primary, values: [primary, warning, danger] }
    size: { type: number, default: 120 }
    speed: { type: string, default: slow, values: [none, slow, normal] }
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
  - { part: ring, property: [rotate], duration: 4s, curve: linear, reduced: static }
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
  read instead. Rotation never runs under reduced motion (also when it is turned on after the page loaded: the word
  stays until the setting is turned off) and stops while the page is in the background.

- `annotate`: `text` is drawn over with a hand-made mark (`mark`: `underline`, `circle`, `box` or `highlight`, in the
  colour `color`: `primary`, `warning` or `danger`). The text stays a plain text node; the mark is a decorative `svg`
  after it with a stroke that keeps its width when stretched. `highlight` is a filled band behind the text. Use it on a
  short phrase: on a phrase that wraps the mark follows the box around all its lines.

- `circle`: `text` is laid around a circle with SVG `textPath`, as a badge or a seal. It is **decorative only**. The
  real text is in the page once, in a visually hidden element, and the ring `svg` is `aria-hidden`, so a reader,
  a search engine and a visitor without styles all get the text in order. The ring shows the text with a dot after
  it, repeated to fill the circle when the text is short, and at a smaller letter size when it is long. `size` is the
  width in px (120 by default; the ring never grows wider than its container). `speed` is how fast the ring turns:
  `slow` (4 seconds a turn, default), `normal` (2 seconds) or `none`. The ring turns inside its box (the box
  never grows, so the page gains no scroll bar), **only under the expressive motion preset** and never under reduced motion;
  the calm render is a still ring. It turns without end, so keep it
  to a badge beside the content and do not put information in it that the page does not also carry. An empty text
  draws nothing.

Inspired by Lucian UX/UI Prompt #392 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#392

Scrambled or glitching text is not offered: it is unreadable to screen readers and to search engines.

## Expressive

All motion on this component belongs to the expressive layer: with `data-motion` off the markup is plain text (and, for
`highlight`, a static band). Only `translate`, `opacity`, `scale` and (the `circle` ring) `rotate` move, with one exception: the `annotate` marks are drawn left to right by opening a
`clip-path` over 600ms when the element is revealed (a paint property, so nothing in the layout moves). Without the
layer, and under reduced motion, the mark is drawn at once.

`as` takes `span`, `p`, `div`, `strong`, `em` or `h1` to `h6`; anything else gives a `span`. With fewer than two words
`rotate` shows the word with no pause button. `interval` is 500ms at least.
