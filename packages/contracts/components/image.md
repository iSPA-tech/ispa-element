---
id: image
status: beta
summary: A picture that reserves its space before it loads, so the page never jumps, with a placeholder, an error fallback and the right loading priority.
anatomy: [root, placeholder, img, fallback]
api:
  props:
    src: { type: string, default: '' }
    alt: { type: string, default: '' }
    width: { type: number }
    height: { type: number }
    ratio: { type: string, default: '' }
    srcset: { type: string, default: '' }
    sizes: { type: string, default: '' }
    priority: { type: boolean, default: false }
    placeholder: { type: string, default: skeleton, values: [none, skeleton, blur] }
    blur: { type: string, default: '' }
    fit: { type: string, default: cover, values: [cover, contain] }
    fallback: { type: string, default: '' }
  slots: [fallback]
  events: [load, error]
states: [loading, loaded, error]
keyboard: []
aria:
  attributes: []
motion:
  - { part: placeholder, property: [opacity], duration: base, curve: standard, reduced: gone at once }
footprint: { width: fluid, height: 'set by width and height, or by ratio; the box exists before the file arrives' }
strings:
  ispa.image.error: Image unavailable
depends_on: []
gate: [light, dark, 375px, keyboard, reduced-motion, axe, no-console-errors]
---

# Image

Use it for every content picture. Its one job is to make layout shift impossible: the box has its size before the file
arrives.

- **Size is required.** Give `width` and `height` (the file's own pixel size), or a `ratio` such as `16/9`. Without
  one of them the component cannot reserve space: Vue warns in development and Blade throws an
  `InvalidArgumentException`.
- **`alt` is required.** Use `alt=""` for a purely decorative picture. The component never invents text.
- **`priority`** is for the picture that is the largest thing on first paint (a hero). It loads `eager` with
  `fetchpriority="high"` and has no placeholder, so the component can never hide or delay the LCP candidate. Every
  other picture is `loading="lazy"` with `decoding="async"`. Never put `priority` on more than one or two pictures.
- `srcset` and `sizes` pass through unchanged. `fit` is `cover` (default) or `contain`.
- **Placeholder** (not for `priority`): `skeleton` (default) is a quiet block, `blur` shows the tiny image given in
  `blur` (a data URI of about 20px) stretched behind the picture, `none` shows nothing. The picture itself is never
  made invisible, so it shows as soon as it paints, with or without JavaScript. For a picture with transparent areas,
  use `placeholder="none"`.
- **Error**: when the file fails, the `fallback` slot (or the `fallback` text, default string `ispa.image.error`) takes
  the place, at the same size. It is an image named by `alt`; with `alt=""` it is hidden from assistive technology and
  has no default text. The picture under it is made invisible, never taken out of the layout, and a new `src` or
  `srcset` starts again at `loading`.
- `ratio` is taken only as numbers (`16/9` or `1.5`), and `blur` only as a `data:image/` URI without quotes.

A picture that finished loading before the script started (server-rendered pages) is detected and counts as loaded.

## Expressive

Under `data-motion="expressive"` the placeholder fades out in 200ms when the picture has loaded. Never on `priority`.
