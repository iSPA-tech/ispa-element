---
id: app-download
status: beta
summary: Links to the App Store and Google Play for a mobile app, as plain text buttons that the site may swap for its own store badges, with an optional QR code on wide screens.
anatomy: [root, group, ios, android, qr, caption]
api:
  props:
    ios: { type: string, default: '' }
    android: { type: string, default: '' }
    appName: { type: string, default: '' }
    qr: { type: string, default: '' }
    size: { type: string, default: base, values: [sm, base, lg] }
  slots: [ios, android]
  events: []
states: [idle, hover, focus-visible]
keyboard:
  - { keys: [Tab], action: move from link to link }
  - { keys: [Enter], action: open the store page }
aria:
  role: group
  attributes: [aria-label]
motion: []
footprint: { width: fluid, min_width: 'the longest store text on one line at 320px, or the links stack', height: 'one row of 44px, 48px or 56px links; the QR block (120px plus caption) shows from md and sits beside the links' }
strings:
  ispa.app-download.app-store: Download on the App Store
  ispa.app-download.google-play: Get it on Google Play
  ispa.app-download.scan: Scan with your phone to download
  ispa.app-download.label: Download {app}
  ispa.app-download.label-default: Download the app
depends_on: [qr-code]
gate: [light, dark, 375px, keyboard, reduced-motion, axe, no-console-errors]
---

# App download

Inspired by Lucian UX/UI Prompt #393 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#393

For a site that has a mobile app: one place with the two store links, and a code to scan from a desktop.

- `ios` is the App Store address and `android` the Google Play address. An empty one is not drawn.
- `appName` is used in the accessible names: a link is named "Download on the App Store, Sổ Tay Công Giáo". The group is
  named by the string `ispa.app-download.label` ("Download {app}"); without `appName` it is named by
  `ispa.app-download.label-default` ("Download the app").
- The links carry no Apple or Google artwork. Each is a text button. The site may put its own badge in the slot `ios` or
  `android`; it replaces the text inside the same link, and the badge's own text or image `alt` names the link. In Blade the slots are named
  `ios-badge` and `android-badge`, because `ios` and `android` are the address attributes there.
- Before script runs, both links have the same neutral look. Once script has read the visitor's platform, the link for
  that platform takes the primary look. Only the colours swap: order, size and position never change, so nothing
  moves. The platform comes from the browser's platform hint and the user agent; an iPad that presents a desktop user
  agent is recognised by its touch points.
- `qr` is the address to encode. When it is set, a QR code (120px, from `qr-code`) with the caption
  `ispa.app-download.scan` shows from the `md` breakpoint up. The block is hidden below it by CSS alone, so a phone
  never draws a code to scan from itself.
- `size`: `sm` (44px high links), `base` (48px, default) or `lg` (56px). Links stack on a narrow screen.

## Expressive

No expressive layer: the calm look is the only look.
