---
id: share-button
status: beta
summary: A button that opens the share sheet of the device, or a small menu of share links and a copy-link item when the device has none.
anatomy: [root, trigger, menu, link, copy]
api:
  props:
    url: { type: string, default: '' }
    title: { type: string, default: '' }
    targets: { type: array, default: [facebook, x, linkedin, email] }
    native: { type: boolean, default: true }
    copy: { type: boolean, default: true }
    label: { type: string, default: '' }
  slots: []
  events: []
states: [closed, open]
keyboard:
  - { keys: [Enter, Space], action: 'on the button: open the share sheet, or open and close the menu' }
  - { keys: [ArrowDown, ArrowUp], action: 'in the menu: move to the next or previous item', wraps: true }
  - { keys: [Home, End], action: 'in the menu: move to the first or last item' }
  - { keys: [Escape], action: 'close the menu and move the focus back to the button' }
aria:
  attributes: [aria-label]
motion:
  - { part: menu, property: [opacity], duration: base, curve: --ease-standard, reduced: appears at once }
footprint: { width: fluid, height: 'one button row; the menu floats below it and adds nothing to the page height' }
strings:
  ispa.share-button.label: Share
  ispa.share-button.copy: Copy link
  ispa.share-button.copied: Link copied
  ispa.share-button.email: Email
depends_on: [copy-button]
gate: [light, dark, 375px, keyboard, reduced-motion, axe, no-console-errors]
---

# Share button

Inspired by Lucian UX/UI Prompt #254 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#254

For an article, a product or an event page. The share links are plain links to each service's public share address.
No script, SDK or tracking of a service is loaded.

- `url`: the page to share. Left empty it is the current page: `location.href` in Vue, `url()->current()` in Blade.
- `title`: the text that goes with it (the post text of X, the subject of an email).
- `targets`: which services, in order: `facebook`, `x`, `linkedin`, `email`. Zalo is not offered: it documents a share
  button that needs its own script and an app id, and its plain share address leads to its home page.
- `label`: the name of the button. Falls back to the string `ispa.share-button.label`.
- `native` (default on): when the browser has the Web Share API on a secure page, the button opens the share sheet of the
  device. A sheet the visitor closes (`AbortError`) is silent: no error, no menu. If the browser refuses, the menu opens.
- Without the Web Share API (desktop Firefox, a page on `http:`) the button opens the menu: one link for each target,
  each opening in a new tab with `rel="noopener noreferrer"`, and, with `copy` (default on), a copy-link item built on
  `copy-button`. The email link opens the mail program in the same tab.
- The menu is a `<details>` element in the server HTML, so the links work without JavaScript. With scripts the menu also
  closes on Escape (the focus goes back to the button), on a press outside, when the focus leaves it and after a link
  is chosen (the focus goes back to the button). It stays open after copying, so the visitor sees "Link copied".
- Arrow keys move between the items; Tab works as well. A link is an ordinary link, so there is no menu role to
  announce.
- The menu opens below the button, from its start edge, and is never wider than the screen minus 32px. When it would run past
  the side of the window it opens from the end edge instead (`data-side="end"`).

## Expressive

The menu fades in. Under reduced motion it appears at once.
