---
id: avatar-group
status: beta
summary: A row of overlapping avatars for the people on a task, a team or a thread, with one "+N" chip for the rest.
anatomy: [root, avatar, more]
api:
  props:
    items: { type: array, default: [] }
    max: { type: number, default: 4 }
    size: { type: string | number, default: default, values: [small, default, large] }
    label: { type: string, default: '' }
  slots: []
  events: []
states: []
keyboard:
  - { keys: [Enter, Space], action: 'on the "+N" button: open or close the list of the other names' }
aria:
  role: group
  attributes: [aria-label]
motion: []
footprint: { width: fluid, height: 'the height of the chosen avatar size: 32px default, 24px small, 40px large' }
strings:
  ispa.avatar-group.label: Members
  ispa.avatar-group.more: '{count} more: {names}'
depends_on: [avatar, popover]
gate: [light, dark, 375px, reduced-motion, axe, no-console-errors]
---

# Avatar group

For the people who work on a task or take part in a thread: a few faces in one row instead of a long list.

- `items`: `{ name, src? }`. An item with a `src` shows the picture; without one it shows the initials of `name`, as
  `avatar` does. `name` is the accessible name of each avatar. Blade also takes `<x-ispa::avatar>` elements as the
  default slot; they are drawn as they are, with no limit and no "+N" chip.
- The avatars overlap by 4px, or 2px when `small`, and by a share of the size when it is a number of pixels. Each has a
  2px ring in the surface colour, so the edges stay clear on any background. The initials are a little smaller than in an
  `avatar` alone, so the next avatar does not cover the second letter.
- `max` (default 4) is the number of avatars shown. When there are more items, one "+N" button ends the row, with N the
  number of items left out. The chip is named by the string `ispa.avatar-group.more` ("3 more: Linh, Minh, An") and
  its `title` lists the same names, so a pointer shows them too. A press opens a popover with those names as a list, so the
  keyboard and touch reach them.
- `size` is an `avatar` size, for the avatars and the chip alike.
- The row is a `group` named by `label`, or by the string `ispa.avatar-group.label` when there is none.

## Expressive

No change.
