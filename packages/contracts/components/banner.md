---
id: banner
status: beta
summary: The shared frame for an announcement strip, a cookie or consent notice and a corner pop-up, fixed to the window and remembered once dismissed; it carries no legal text.
anatomy: [root, content, actions, close-button]
api:
  props:
    variant: { type: string, default: announcement, values: [announcement, consent, popup] }
    placement: { type: string, default: '', values: [top, bottom, bottom-start, bottom-end] }
    storageKey: { type: string, default: '' }
    dismissible: { type: boolean, default: true }
    dismissFor: { type: number, default: 0 }
    modelValue: { type: boolean, default: true }
    label: { type: string, default: '' }
  slots: [default, actions]
  events: [update:modelValue, dismiss]
states: [hidden, visible, hover, focus-visible, dismissed]
keyboard:
  - { keys: [Escape], action: 'close an announcement or a popup (not a consent notice)' }
  - { keys: [Enter, Space], action: press the focused button }
aria:
  role: 'region (announcement), dialog (consent, popup)'
  attributes: [aria-label, aria-modal]
motion:
  - { part: root, property: [translate, opacity], duration: base, curve: --ease-smooth, reduced: appears at once }
footprint: { width: fluid, height: 'its content; always fixed to the window, never in the page flow' }
strings:
  ispa.banner.close: Close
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
- `dismissible` adds a close button. The `actions` slot is for the site's own buttons; in Vue it receives
  `close()`, in Blade the markup can call `close()`.
- `announcement` is a labelled region. `consent` and `popup` are non-modal dialogs: they never trap or steal focus.
  Escape closes an announcement or a popup. It does not close a consent notice, because the visitor must choose with
  the buttons.
- `modelValue` is whether it is open (`v-model`).

## Expressive

Under `data-motion="expressive"` the banner slides in from its edge and fades in over 200ms.
