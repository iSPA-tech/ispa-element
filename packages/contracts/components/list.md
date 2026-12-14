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
depends_on: [list-item, list-item-meta]
gate: [light, dark, 375px, reduced-motion, axe, no-console-errors]
replaces:
  antd: a-list
  props: { dataSource: dataSource, itemLayout: itemLayout, split: split }
  slots: { renderItem: renderItem }
  unsupported: [bordered, grid, header, footer, loading, loadMore, pagination, rowKey, size, locale]
---

# List

The ant-design `a-list`. The `renderItem` slot is called once for every record in `dataSource` with `{ item, index }`, and
returns an `i-list-item`.

- `split` (default true) draws a line between items. `itemLayout="vertical"` stacks each item's content and extra.
- Without records the list shows its `empty` slot, or "No data".
- Anything put in the default slot is shown after the records, so a page can also write its `i-list-item` elements by hand.
- Not supported: `header`, `footer`, `grid`, `loading`, `loadMore`, `pagination`: the codemod reports them.

## Expressive

No expressive effect of its own.
