---
title: A table that works on a phone
summary: Scroll with a fixed action column, or a list.
en: [responsive table, mobile table, table on a phone, wide table, horizontal scroll table, fixed action column]
vi: [bảng trên điện thoại, bảng responsive, cuộn ngang bảng, bảng rộng]
---

## Dependencies

- `lookup show table` for `scroll` and `fixed`: React's `ITable` has neither.

## Behaviour

- A table scrolls sideways inside its box only with `scroll.x`; without it a wide table runs out.
- `['key' => 'actions', 'fixed' => 'right', 'width' => 96]` with `:scroll="['x' => 640]"` (Blade) keeps the action in sight. Give the other columns a width.
- On 375 px one button or a menu fits in the fixed column. For two or three actions use a list of cards on a phone.

## Accessibility

- Every action has the name of its record.

## Common mistakes

- `overflow-x-auto` around the whole page.
