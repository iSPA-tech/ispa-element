---
id: sortable-list
status: beta
summary: A list whose items the visitor reorders with a handle, from the keyboard or with a pointer, with each step announced to screen readers.
anatomy: [root, item, handle, content, instructions, live]
api:
  props:
    modelValue: { type: array, default: [] }
    itemKey: { type: string, default: id }
    itemLabel: { type: string | function, default: label }
    disabled: { type: boolean, default: false }
    name: { type: string, default: '' }
  slots: [item]
  events: ['update:modelValue', change]
states: [idle, held, dragging, disabled]
keyboard:
  - { keys: [Space, Enter], action: 'on a handle: pick the item up; when it is held, drop it' }
  - { keys: [ArrowUp, ArrowDown], action: 'when held: move the item one place' }
  - { keys: [Home, End], action: 'when held: move the item to the first or last place' }
  - { keys: [Escape], action: 'when held: put the item back where it was' }
  - { keys: [Tab], action: 'when held: drop the item, then move the focus on' }
aria:
  attributes: [aria-pressed, aria-describedby, aria-live, aria-label]
motion:
  - { part: item, property: [translate], duration: fast, curve: --ease-smooth, reduced: the other items jump at once }
footprint: { width: fluid, height: 'one row for each item; a line of help is added under the list while an item is held' }
strings:
  ispa.sortable-list.move: 'Move {label}'
  ispa.sortable-list.instructions: 'Press Space to pick up. Use the arrow keys to move, Space to drop, Escape to cancel. Or press one handle, then another, to move the item there.'
  ispa.sortable-list.picked: '{label} picked up, position {position} of {total}.'
  ispa.sortable-list.moved: '{label}, position {position} of {total}.'
  ispa.sortable-list.dropped: '{label} dropped at position {position} of {total}.'
  ispa.sortable-list.cancelled: 'Move cancelled. {label} is back at position {position}.'
  ispa.sortable-list.hint: 'Press another handle to move the item there, or press Escape to cancel.'
depends_on: []
gate: [light, dark, 375px, keyboard, reduced-motion, axe, no-console-errors]
---

# Sortable list

For an ordered set the visitor arranges: the rows of a repeater, the steps of a form, a menu, a ranking. Every move
works from the keyboard, so drag and drop is never the only way.

- `modelValue` is the list. The component never changes it; it emits the new array on a drop (`v-model`).
  A change of the page is shown, also one made in place (`push`, `splice`). While an item is held or dragged it waits: the drop keeps the
  new order for the rows that are still there, with the new and changed rows of the page; Escape shows the list of the page.
- `itemKey` names the field that identifies an item (default `id`). `itemLabel` names the field with the text read out
  in announcements and in the name of the handle (default `label`), or is a function that returns it.
- The `item` slot draws the content of a row (`{ item, index }`). Without it the row shows the label.
- `disabled` removes the handles from the tab order and ignores the pointer.
- The root is a `ul`; each `li` holds a handle button and the row content. The handle is named "Move {label}", points
  to the instructions with `aria-describedby`, and has `aria-pressed="true"` while its item is held. It is at least 44px
  wide and tall, and has `touch-action: none` so a touch drag does not scroll the page.

## Keyboard

Space or Enter on a handle picks the item up. The arrow keys, Home and End move it; Space or Enter drops it; Escape puts
it back; Tab drops it and moves on. The focus stays on the handle of the moved item the whole time. A live region
(`aria-live="assertive"`) announces each step with the new position.

While an item is held, the list shows the new order, but `update:modelValue` and `change` have not fired. They fire
once, on the drop, and only when the order changed. `change` carries `{ from, to, item }`. Escape and a drop where the
item started fire nothing.

## One press

A handle activated without movement (a tap, a click, a screen reader's double tap, voice control, a switch) picks the item
up. While an item is held, pressing a handle moves it to that handle's place and drops it; pressing its own handle drops
it where it is. So reordering needs neither the keyboard nor a drag. While an item is held, the line
`ispa.sortable-list.hint` shows under the list.

While an item is held, a pointer press does not start a drag, so a move in progress is never thrown away.

## Pointer

A press on the handle captures the pointer; the item follows it, the others slide aside, and the drop happens when the
pointer is released. Pressing Escape while dragging cancels. Near the top or bottom edge, the page or the box
that scrolls the list scrolls by itself.

## Blade

`<x-ispa::sortable-list name="order">` takes `<x-ispa::sortable-list.item value="…" label="…">` children. Each item writes
`<input type="hidden" name="order[]" value="…">`, and the script moves the `li` itself, so a plain form post sends the
new order. The root dispatches `ispa-sortable-list-change` with `{ from, to, order }` (`order` is the list of values).
`name` is ignored by the Vue adapter, which has no form to post.

## Expressive

The other items slide aside with `translate`; the held or dragged item lifts with a shadow. Under reduced motion the
others jump at once and the lift is a plain ring.
