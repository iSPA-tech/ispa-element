---
title: A table that works on a phone
summary: Scroll with a fixed action, or cards.
en: [responsive table, mobile table, table on a phone, table as cards, card list, horizontal scroll table, fixed action column, sticky column, wide table]
vi: [bảng trên điện thoại, bảng responsive, bảng dạng thẻ, cuộn ngang bảng, cố định cột thao tác, bảng rộng]
vue: [button, table, tag]
react: [button, table, tag]
blade: [button, table, tag]
group: Data management
---

## Dependencies

- Props: `rows` and `edit(person)`. Blade: `edit` is a function that returns the address of the page.
- In the releases after 2026.12.27, Vue, React and Blade have this in the table: `stack` (cards in a narrow box) and `fold` on a column. Try them first; the files below are for older versions, and for a card with a layout of its own.
- React `ITable` has no `scroll`, `fixed` or `responsive`: `ScrollTable.tsx` holds the last column with Tailwind utilities.
- Blade: sorting is a link (`?sort=joined&order=ascend`), so the controller sorts.

## Which one

| Choose | When |
|---|---|
| `stack` on the table | People look for one record, and a card with one line for each column is enough. The markup is there once, so an `id` is too. |
| `ScrollTable` | People compare rows, sort, or select many. Columns have to stay in line. One short action, or a menu, fits in the fixed column. |
| `TableOrCards` | People look for one record, read it and act on it. Two to six fields. Two or three actions, or long text. |
| Fewer columns | The left out ones are on the page of the record. In Vue and Blade a column takes `responsive` (Blade: `className` with `max-md:hidden`). |

At 360 px a fixed column of 84 px leaves about 240 px for the others. Two fixed buttons leave half of that: choose cards or a menu.

## Behaviour

- `ScrollTable`: the table scrolls inside its box and the page does not. The fixed column stays at the end.
- `TableOrCards`: table and cards show the same rows and the same `fields`. CSS shows one of them, at `md` (768 px).
- Cards have no header to sort by. When order matters on a phone, put a select with the orders above the list.

## Accessibility

- Every button has the name of its record, in the table and on the card.
- The hidden one has `display: none`: it is not read and takes no focus.
- `ScrollTable`: `scroll-padding` keeps a focused header clear of the fixed column. The table scrolls with the arrow keys once a control in it has the focus.
- Cards are a list, so a screen reader says how many there are; the buttons are large.

## Common mistakes

- `fixed` without a width on every column, or without `scroll.x`: the columns shrink, or the table runs out of its box.
- An `id` in a row of `TableOrCards`: it is in the page twice.
- A table with one column on a phone that repeats the others as text: a screen reader then reads "row 3, column 1" for what is a list.
- `overflow-x-auto` around the page: headers and dialogs then move with it.
