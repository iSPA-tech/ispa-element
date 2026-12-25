---
id: badge
status: beta
summary: Small pill label in a status colour, with an optional leading dot and an optional remove button.
anatomy: [root, dot, label, remove]
api:
  props:
    variant: { type: string, default: null, values: [default, primary, secondary, success, warning, danger, info, none], deprecated_alias: type }
    size: { type: string, default: md, values: [sm, md, lg] }
    dot: { type: boolean, default: false }
    dismissible: { type: boolean, default: false, deprecated_alias: dismiss }
  slots: [default]
  events: [click, dismiss]
states: [idle, hover, focus-visible]
keyboard:
  - { keys: [Tab], action: move to the remove button }
  - { keys: [Enter, Space], action: remove }
aria:
  attributes: [aria-label]
motion: []
footprint: { width: fixed, height: '20px sm, 24px md, 32px lg' }
strings:
  ispa.badge.remove: Remove
depends_on: []
gate: [light, dark, 375px, keyboard, reduced-motion, axe, no-console-errors]
---

# Badge

## Variants

- `default`: surface with a border.
- `secondary`: sunken surface.
- `primary`: soft brand fill.
- `success`, `warning`, `danger`, `info`: soft status fill with ink text.
- `none`: no colours, for a class of the page. That class sets the background and the text, and the border when there is to be one.

Without `variant` (and without its old name `type`) the badge is `default`. An unknown variant or size renders as the
default one, and so does a name such as `constructor` that every object of the language has. Pages pass values that come
from data, so this must never break.

## Remove button

With `dismissible`, the badge ends in a small button. Activating it emits `dismiss`, and also `click` with the
event: 0.x emitted `click` from this button and pages listen for it. The badge does not remove itself; the page
does, in its handler.

The button's name is the string `ispa.badge.remove` ("Remove"). When several badges sit together, a screen
reader hears the label, then "Remove", for each. Its pointer target is 24px, larger than the 16px drawing.

In the component adapters (Vue, React) `click` is an event of the remove button only: a click on the label does not emit
it, and a `click` listener on a badge without `dismissible` never fires, as in 0.x. A badge is a label, not a button. In
Blade there are no component events: the button dispatches a bubbling `dismiss`, and a `click` listener on the tag is the
browser's own, so it hears a click anywhere on the badge. Use `dismiss` for the button in every adapter.

## Sizes

| Size | Padding | Text |
|---|---|---|
| `sm` | `px-2 py-0` | 14px |
| `md` | `px-3 py-0.5` | 14px |
| `lg` | `px-4 py-1` | 16px |

## Replacing 0.x

| 0.x prop | 2.x |
|---|---|
| `type` | `variant` (`type` still works) |
| `dismiss` | `dismissible` (`dismiss` still works) |
| `dotClass` | removed; no page used it. The dot takes the text colour |

When both the new prop and its alias are given, the new prop wins, also when it says `default`. Colours now come from the status tokens,
so they follow the theme; 0.x used fixed Tailwind 2 colours.
