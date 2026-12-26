---
id: badge-count
status: beta
summary: Count or dot on the corner of an element, or a status dot with a text.
anatomy: [root, count, dot, status, text]
api:
  props:
    count: { type: number | string, default: null }
    dot: { type: boolean, default: false }
    overflowCount: { type: number, default: 99 }
    showZero: { type: boolean, default: false }
    status: { type: string, default: '', values: ['', success, processing, default, error, warning] }
    text: { type: string, default: '' }
    numberStyle: { type: object }
    offset: { type: array }
    label: { type: string, default: '' }
  slots: [default]
  events: []
states: [idle, hidden]
keyboard: []
aria:
  attributes: [aria-hidden]
motion: []
footprint: { width: fixed, height: '20px count, 6px dot' }
strings: {}
depends_on: []
gate: [light, dark, 375px, keyboard, reduced-motion, axe, no-console-errors]
---

# Badge count

(`i-badge` is the status pill; this one is the number on a corner.)

- Around an element (default slot): the count sits on its top right corner. `offset` is `[x, y]` in pixels.
- Without a slot: the count alone, inline.
- `count` above `overflowCount` shows as `99+`. Zero is hidden unless `showZero` is set.
- `dot` shows a small dot in place of the number.
- `status` with `text` is a coloured dot and a label, inline; nothing sits on a corner then.
- `numberStyle` is a style object for the count.
- `count` as text that is a number (`"12"`) counts as that number; any other text is shown as it is.

The count is part of the text of the page, so a screen reader reads it after the element it sits on. Give the
element a name that makes the number meaningful ("Inbox", then "12"), or set `label` ("3 unread messages"): it is
then read in place of the number or the dot.
