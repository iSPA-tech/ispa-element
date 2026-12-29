---
id: list
status: beta
summary: Vertical list of records, each drawn by a slot, with lines between them.
anatomy: [root, item, empty]
api:
  props:
    dataSource: { type: array, default: [] }
    itemLayout: { type: string, default: horizontal, values: [horizontal, vertical] }
    split: { type: boolean, default: true }
    loading: { type: boolean, default: false }
  slots: [renderItem, default, empty]
  events: []
states: [idle, empty]
keyboard: []
aria:
  role: list
  attributes: [aria-label, aria-labelledby]
motion: []
footprint: { width: fluid }
strings:
  ispa.list.empty: No data
  ispa.list.loading: Loading
depends_on: [list-item, list-item-meta]
gate: [light, dark, 375px, reduced-motion, axe, no-console-errors]
---

# List

The `renderItem` slot is called once for every record in `dataSource` with `{ item, index }`, and
returns an `i-list-item`.

- `loading` shows three placeholder rows with `aria-busy` and the hidden text `ispa.list.loading`.
- `split` (default true) draws a line between items. `itemLayout="vertical"` stacks each item's content and extra.
- Without records the list shows its `empty` slot, or "No data".
- Anything put in the default slot is shown after the records, so a page can also write its `i-list-item` elements by hand.
- Not supported: `header`, `footer`, `grid`, `loadMore`, `pagination`.

## Flutter

`IList` takes `children`, which are `IListItem`s or other widgets, with an optional `title` and `action`
above the box. `bordered: false` leaves the box out and `split: false` the lines. It builds every row, so
a long list belongs in a `ListView.builder` with `IListItem`s of its own.

## Expressive

No expressive effect of its own.
