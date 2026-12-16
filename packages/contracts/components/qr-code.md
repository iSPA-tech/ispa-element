---
id: qr-code
status: beta
summary: A QR code for a link or a short text, drawn as one SVG path that stays sharp at any size, with an optional centre icon and a download button.
anatomy: [root, svg, icon, download, error]
api:
  props:
    value: { type: string }
    size: { type: number, default: 160 }
    ecc: { type: string, default: M, values: [L, M, Q, H] }
    icon: { type: string, default: '' }
    label: { type: string, default: '' }
    download: { type: boolean, default: false }
    color: { type: string, default: ink, values: [ink, primary] }
  slots: []
  events: []
states: [ready, error]
keyboard:
  - { keys: [Enter, Space], action: press the Download button }
aria:
  role: img
  attributes: [aria-label, viewBox]
motion: []
footprint: { width: fixed, min_width: 'size px (default 160px)', height: 'size px (default 160px), plus the download button when it is on' }
strings:
  ispa.qr-code.label: QR code
  ispa.qr-code.download: Download
  ispa.qr-code.error: This text is too long for a QR code
depends_on: []
gate: [light, dark, 375px, keyboard, reduced-motion, axe, no-console-errors]
---

# QR code

Inspired by Lucian UX/UI Prompt #478 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#478

For a link to open on a phone: a ticket, a pay-by-phone page, a Wi-Fi or contact card.

- `value` is required. It is stored as UTF-8, so text with Vietnamese diacritics scans back unchanged.
- `size`: the side in pixels (default 160). The code is a vector, so it is sharp at any size.
- `ecc`: the error correction level, `L`, `M` (default), `Q` or `H`. It is forced to `H` when `icon` is set, because the
  icon hides the middle of the code.
- `icon`: an image URL drawn in the centre on a square in the surface colour, at most 20% of the width.
- `label`: the accessible name of the image. Falls back to the string `ispa.qr-code.label`.
- `download`: shows a button (string `ispa.qr-code.download`) that saves the code as `qr-code.svg`, without the centre
  icon.
- `color`: `ink` (default) or `primary` for the dark squares. The background is always white with a quiet zone of four
  squares around the code, in light and dark mode alike, because a phone reads dark squares on a light ground best.
- The code is one `<svg role="img">` with a single `<path>` and `shape-rendering="crispEdges"`. The Blade view writes an
  empty square of the final size and the script draws the code in it, so the layout does not move. Inside `<noscript>`
  the value is shown as text.
- A value too long for a QR code does not throw: the code is replaced by a bordered square with the string
  `ispa.qr-code.error`, and `data-state` is `error`.
