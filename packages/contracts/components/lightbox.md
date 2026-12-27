---
id: lightbox
status: beta
summary: A grid of image thumbnails that open the full image in a dialog with previous and next, a counter, a caption, swipe and zoom.
anatomy: [root, thumbnail, dialog, image, caption, counter, close-button, previous-button, next-button, zoom-button]
api:
  props:
    items: { type: array, default: [] }
    columns: { type: number, default: 3, values: [2, 3, 4] }
    ratio: { type: string, default: '4/3' }
    modelValue: { type: number, default: null }
  slots: []
  events: [update:modelValue, open, close]
states: [idle, hover, focus-visible, open, zoomed]
keyboard:
  - { keys: [Enter], action: open the focused thumbnail }
  - { keys: [ArrowLeft, ArrowRight], action: 'previous or next image, wrapping at the ends' }
  - { keys: ['+', '-'], action: toggle zoom }
  - { keys: [Escape], action: close and return focus to the thumbnail }
aria:
  role: dialog
  attributes: [aria-label, aria-modal, aria-pressed]
motion:
  - { part: dialog, property: [opacity, scale], duration: base, curve: --ease-smooth, reduced: appears at once }
  - { part: image, property: [opacity], duration: fast, curve: --ease-standard, reduced: swaps at once }
  - { part: image, property: [scale], duration: base, curve: --ease-smooth, reduced: jumps to the zoom }
footprint: { width: fluid, height: 'rows of the chosen ratio; the dialog never changes the page height' }
strings:
  ispa.lightbox.close: Close
  ispa.lightbox.prev: Previous image
  ispa.lightbox.next: Next image
  ispa.lightbox.zoom: Zoom
  ispa.lightbox.counter: '{n} of {total}'
  ispa.lightbox.error: The picture could not be loaded
depends_on: [image]
gate: [light, dark, 375px, keyboard, reduced-motion, axe, no-console-errors]
---

# Lightbox

A photo gallery. Each thumbnail is a real link to the full image, so search engines see the images, and a visitor
without JavaScript still gets the picture. A click with Ctrl, Cmd, Shift or Alt is left to the link. A `src` that may not be a
link (`javascript:`, `vbscript:`, `data:`) gives a thumbnail without `href`, except a `data:image/` picture, which keeps it: without
it the keyboard could not reach the thumbnail, and browsers never open such an address as a page.

- `items`: `{ src, thumb?, alt, caption?, width?, height? }`. `thumb` is a smaller file for the grid; `width` and
  `height` reserve the thumbnail space. `alt` is required text.
- `columns` is 2, 3 or 4 (two on a phone). `ratio` is the shape of every thumbnail, default `4/3`.
- `modelValue` is the index of the open image, or `null` when closed (`v-model` works).
- The dialog is a native `<dialog>`: the page behind is inert, Escape closes it and focus goes back to the thumbnail
  that opened it. Opened from inside a modal, Escape closes the lightbox only. The full image file is requested only when it opens; thumbnails load lazily.
- Left and Right (or a swipe) change the image and wrap at the ends. A press on the image, or `+` and `-`, toggles
  zoom (2x), and the image follows the pointer while zoomed; on a touch screen a drag pans it.
- A loading picture shows a spinner; a broken one shows `ispa.lightbox.error`. The counter and the caption are a polite
  live region.
- The dialog is named by the caption of the current image, or its alt text. A counter shows "2 of 6".

## Flutter

The buttons to the previous and the next picture show from 600px. On a phone a finger swipes; a screen reader finds
"Next image" and "Previous image" among the actions of the picture.

## Expressive

Under `data-motion="expressive"` the dialog fades and grows from 96% in 200ms and the image fades between pictures
in 150ms.
