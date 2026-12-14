---
id: table
status: beta
summary: A data table with ant-design's column API - sorting, row selection, expandable and tree rows, fixed columns, pagination.
anatomy: [root, container, scroll, thead, th, sorters, sorter, selection, tbody, row, td, selection-cell, expand, expanded-row, tree-expand, indent, empty-row, empty]
api:
  props:
    columns: { type: array, default: [] }
    dataSource: { type: array, default: [] }
    rowKey: { type: string | function, default: key }
    pagination: { type: object | boolean }
    loading: { type: boolean | object, default: false }
    size: { type: string, default: large, values: [large, middle, small] }
    scroll: { type: object }
    rowSelection: { type: object }
    rowClassName: { type: string | function }
    customRow: { type: function }
    locale: { type: object }
    showHeader: { type: boolean, default: true }
    expandable: { type: object }
    expandedRowKeys: { type: array }
    defaultExpandedRowKeys: { type: array }
    defaultExpandAllRows: { type: boolean, default: false }
    rowExpandable: { type: function }
  slots: [bodyCell, headerCell, emptyText, expandedRowRender]
  events: [change, expand, expandedRowsChange, 'update:expandedRowKeys']
states: [loading, empty, row-hover, row-selected, column-sorted]
keyboard:
  - { keys: [Tab], action: 'reaches each sortable header, then the checkboxes and buttons of the rows' }
  - { keys: [Enter, Space], action: 'on a sortable header, sorts ascending, then descending, then not at all' }
  - { keys: [Space], action: 'on a row checkbox, selects the row' }
aria:
  role: table
  attributes: [aria-sort, aria-selected, aria-expanded, aria-label]
motion: []
footprint: { width: fluid, height: 'header and rows 39px small (8px padding), 47px middle (12px 8px), 55px large (16px); 32px selection column, 48px expand column; empty body 151px small (ant-design simple empty, 32px margins)' }
strings:
  ispa.table.selectAll: Select all
  ispa.table.selectRow: Select row
  ispa.table.expand: Expand row
  ispa.table.collapse: Collapse row
  ispa.table.sortAsc: Click to sort ascending
  ispa.table.sortDesc: Click to sort descending
  ispa.table.cancelSort: Click to cancel sorting
depends_on: [checkbox, radio, empty, pagination, spin]
gate: [light, dark, 375px, keyboard, axe, no-console-errors]
replaces:
  antd: a-table
  props: { columns: columns, dataSource: dataSource, rowKey: rowKey, pagination: pagination, loading: loading, size: size, scroll: scroll, rowSelection: rowSelection, rowClassName: rowClassName, customRow: customRow, locale: locale, showHeader: showHeader, expandable: expandable, expandedRowKeys: expandedRowKeys, defaultExpandedRowKeys: defaultExpandedRowKeys, defaultExpandAllRows: defaultExpandAllRows, rowExpandable: rowExpandable }
  events: { change: change, expand: expand, expandedRowsChange: expandedRowsChange }
  slots: { bodyCell: bodyCell, headerCell: headerCell, emptyText: emptyText, expandedRowRender: expandedRowRender }
  # `emptyText` as an attribute (2 uses) has no mapping; the emptyText slot is mapped above.
  unsupported: [bordered, title, footer, summary, sticky, tableLayout, components, transformCellText, rowClick, childrenColumnName, indentSize, showSorterTooltip, sortDirections, customHeaderRow, expandIcon, expandRowByClick, getPopupContainer]
---

# Table

Columns, data and events have ant-design-vue 4.2.6's shape.

```vue
<i-table
  :columns="columns"
  :data-source="rows"
  row-key="uuid"
  size="small"
  :pagination="{ current: page, pageSize: 20, total, showSizeChanger: true }"
  :row-selection="{ selectedRowKeys: chosen, onChange: (keys) => (chosen = keys) }"
  :scroll="{ x: 960 }"
  :loading="loading"
  @change="(pagination, filters, sorter) => load(pagination.current, sorter)"
>
  <template #bodyCell="{ column, record }">
    <template v-if="column.key === 'name'"><a :href="record.url">{{ record.name }}</a></template>
  </template>
</i-table>
```

## Columns

`title`, `dataIndex` (a key or a path array), `key`, `width`, `fixed` (`left`, `right`, `true`), `align`,
`ellipsis`, `sorter` (`true` for a server sort, or a compare function), `sortOrder` (controlled), `defaultSortOrder`,
`sortDirections`, `customRender({ text, record, index, column })`, `responsive` (screens the column shows on) and
`className`. A column with `children` is a header group: it spans its columns, which can be groups again, and the
body draws the leaves (sorting reads top-level columns only). A cell shows the `bodyCell` slot when the slot renders something for that column, otherwise
`customRender`, otherwise the value at `dataIndex`.

## Behaviour

- **Pagination.** Ten records a page unless `pagination` is `false`. With a `total` above the number of records
  (a server page), the records are shown as they are; otherwise the page is cut from the records. The pagination is
  hidden when there is nothing to page. Its size follows the table (`xs` for small and middle).
- **Change event.** `change(pagination, filters, sorter, { action, currentDataSource })` on a page, page size or
  sort change, with `sorter = { column, columnKey, field, order }`. `pagination.onChange(page, pageSize)` is called
  too.
- **Sorting.** A click or Enter/Space on a sortable header cycles ascend, descend, none. `sorter: true` does not sort
  the records: the server does.
- **Selection.** `rowSelection.selectedRowKeys` keeps keys of other pages, so a selection survives a page change;
  `onChange(keys, rows)` reports rows from every page seen. The header box selects the enabled rows of the page.
- **Expansion.** The `expandedRowRender` slot adds a 48px expand column. Records with `children` are tree rows,
  indented 15px a level, with the expand button in the first column.
- **Fixed columns** are sticky; a shadow shows on the edge while the table is scrolled.
- **Empty.** `i-empty` in its simple look with 32px margins (ant-design's table empty height), the
  `locale.emptyText` text, or the `emptyText` slot.

Not supported (no admin page used them): column filters, `bordered`, `summary`, `title` and `footer`.
`a-table-column` children are rewritten by hand into `columns`.

## Expressive

Under `data-motion="expressive"` a row tint fades in and out (`transition-colors`, 100ms; 150ms for a selected row), and the active sort caret turns in (`animate-caret-turn`, 240ms, `rotate` only). While `loading`, the table shows skeleton rows in place of the spinner overlay: one page of them, at most ten, hidden from assistive technology, with `aria-busy` on the table. Without the switch the spinner overlay stays. No `backdrop-blur` is used anywhere in the table, so scrolling a long page does not repaint every row.
