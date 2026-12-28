---
id: list-item
status: beta
summary: One record of a list, with its content, and an optional block of actions or extra content at the end.
anatomy: [root, content, actions]
api:
  props: {}
  slots: [default, actions, extra]
  events: []
states: [idle]
keyboard: []
aria:
  role: listitem
  attributes: []
motion: []
footprint: { width: fluid, min_width: 'rows have 12px of space above and below; under 640px the actions sit below the content' }
strings: {}
depends_on: []
gate: [light, dark, 375px, reduced-motion, axe, no-console-errors]
---

# List item

The default slot is the content. The `actions` slot is a row of small actions under the
content, and `extra` is a block at the end (a picture).

## Flutter

`IListItem` is a row for a phone: `leading`, `title`, `tag`, `description`, a `child` under them and
`trailing` at the end, which takes at most 55% of the row. With `onPressed` the whole row is one
button with an arrow at the end. With `selected` it is one answer of several: a screen reader hears
whether it is chosen, and the chosen one has a check mark. `danger` is for an action that cannot be
undone. A control in `trailing` keeps its own press.

React Native has no list of its own yet.

## Expressive

No expressive effect of its own.
