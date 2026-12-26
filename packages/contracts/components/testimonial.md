---
id: testimonial
status: beta
summary: One customer quote with the person who said it, an optional photo and star rating, and optional Review structured data.
anatomy: [root, rating, quote, author, avatar, role]
api:
  props:
    quote: { type: string, default: '' }
    author: { type: string, default: '' }
    role: { type: string, default: '' }
    avatar: { type: string, default: '' }
    rating: { type: number, default: 0 }
    jsonLd: { type: boolean, default: false }
    itemReviewed: { type: object, default: null }
  slots: [default]
  events: []
states: [idle]
keyboard: []
aria:
  attributes: []
motion: []
footprint: { width: fluid, height: 'the quote plus one line for the person; never changes after load' }
strings: {}
depends_on: [image, rate]
gate: [light, dark, 375px, reduced-motion, axe, no-console-errors]
---

# Testimonial

A card for one customer quote. It is a `figure` with a `blockquote` and a `figcaption`, so the quote, the name and the
role are real text that search engines and screen readers read.

- `quote`: the text. The default slot replaces it when the quote needs markup.
- `author` and `role`: who said it, for example "Linh Tran" and "Head of operations, Acme".
- `avatar`: a photo URL, drawn with `image` as a decorative circle (the name next to it already says who it is).
- `rating`: 0 to 5, half steps allowed. It is drawn as read-only stars; at 0 nothing is drawn. The score is printed beside the stars
  with one decimal.
- `jsonLd`: adds `Review` structured data. It is written only when `jsonLd` is on **and** `itemReviewed` is set
  (`{ name, type }`, `type` defaults to `Organization`) **and** `rating` is above 0, because Google needs all three;
  with any of them missing nothing is written. Do not mark up a quote the visitor cannot see on the page.

Stack and wall layouts are page recipes: put several testimonials in a grid, or inside a `carousel`.

## Expressive

No expressive effect of its own.
