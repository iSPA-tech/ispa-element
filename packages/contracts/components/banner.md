---
id: banner
status: beta
summary: The shared frame for an announcement strip, a cookie or consent notice and a corner pop-up, fixed to the window and remembered once dismissed; it carries no legal text.
anatomy: [root, content, messages, rotate, actions, close-button]
api:
  props:
    variant: { type: string, default: announcement, values: [announcement, consent, popup] }
    placement: { type: string, default: '', values: [top, bottom, bottom-start, bottom-end] }
    storageKey: { type: string, default: '' }
    dismissible: { type: boolean, default: true }
    dismissFor: { type: number, default: 0 }
    modelValue: { type: boolean, default: true }
    label: { type: string, default: '' }
    messages: { type: array, default: [] }
    interval: { type: number, default: 5000 }
  slots: [default, actions]
  events: [update:modelValue, dismiss]
states: [hidden, visible, hover, focus-visible, dismissed, rotating, paused]
keyboard:
  - { keys: [Escape], action: 'with the focus inside it, close an announcement or a popup (not a consent notice)' }
  - { keys: [Enter, Space], action: 'press the focused button: previous, pause or play, next, close or one of your own' }
aria:
  role: 'region (announcement), dialog (consent, popup)'
  attributes: [aria-label, aria-modal, aria-live]
motion:
  - { part: root, property: [translate, opacity], duration: base, curve: --ease-smooth, reduced: appears at once }
  - { part: messages, property: [opacity], duration: base, curve: standard, reduced: changes at once }
footprint: { width: fluid, height: 'its content; always fixed to the window, never in the page flow' }
strings:
  ispa.banner.close: Close
  ispa.banner.pause: Pause
  ispa.banner.play: Play
  ispa.banner.previous: Previous message
  ispa.banner.next: Next message
depends_on: []
gate: [light, dark, 375px, keyboard, reduced-motion, axe, no-console-errors]
---

# Banner

One frame for three kinds of notice. The site supplies the words: the component ships **no legal text**, so a consent
notice is only as compliant as the copy and the buttons you put in it.

- `variant`: `announcement` (a strip across the top), `consent` (a card across the bottom with its own buttons in the
  `actions` slot) or `popup` (a small card in the bottom-right corner). `placement` overrides the default place:
  `top`, `bottom`, `bottom-start` or `bottom-end`.
- The banner is always `position: fixed`, so it never pushes the page and causes no layout shift. Add bottom padding
  to the page if it must not cover the last lines.
- The server HTML carries it hidden. The page script shows it after reading the browser's storage, so a cached page
  stays cacheable and a visitor who dismissed it never sees it flash.
- `storageKey` remembers the choice in `localStorage`; empty means nothing is stored. `dismissFor` is the number of
  days to stay away (0 remembers for a year). Storage that is blocked or full is ignored and the banner simply shows
  again on the next visit.
- `dismissible` adds a close button. A `consent` notice has none unless the page sets `dismissible` itself. The `actions` slot is for the site's own buttons; in Vue it receives
  `close()`, in Blade the markup can call `close()`.
- `announcement` is a labelled region. `consent` and `popup` are non-modal dialogs: they never trap or steal focus.
  Escape closes an announcement or a popup when the focus is inside it. Elsewhere on the page the key is for something
  else (a dialog, a list) and must not store a dismissal. It does not close a consent notice, because the visitor must choose with
  the buttons.
- `modelValue` is whether it is open (`v-model`). In Blade `:model-value="false"` keeps it closed.

While it shows, its height is set on the root element (`--ispa-banner-top` or `--ispa-banner-bottom`), so the other
fixed and sticky elements of that edge stack after it. When it closes with the focus inside, the focus goes back to
where it came from.

## Rotating messages

`messages` is a list of plain-text strings (Blade takes it as an array prop; text is escaped, so markup is not
allowed) that replaces the default slot. One message is rendered as it is. Two or more rotate one at a time every
`interval` milliseconds (default `5000`, at least `1000`), and the banner shows previous and next buttons and a pause
button.

- All messages sit in one grid cell, so the banner is as tall as the longest and nothing moves when it changes.
  Only the current message is visible and read: the others are `visibility: hidden`.
- Rotation waits while the pointer is over the banner, while the focus is inside it and while the page is in the
  background, then counts a full `interval` again. The pause button stops it until it is pressed again; the label
  changes between Pause and Play (WCAG 2.2.2).
- Under reduced motion nothing rotates and the pause button is not shown. Previous and next still work, so the
  messages are a manual list. When reduced motion is turned on after the page loaded, the current message stays until
  the setting is turned off.
- There is no live region while it rotates by itself. When the person presses previous or next, a polite live text
  says the new message once.
- A dismissed or closed banner does not rotate.

## Expressive

Under `data-motion="expressive"` the banner slides in from its edge and fades in over 200ms, and a rotating message crossfades with `opacity` over 200ms; without it the message changes at once.
