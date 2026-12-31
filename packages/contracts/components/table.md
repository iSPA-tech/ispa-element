---
id: table
status: beta
summary: A data table with a column API for sorting, row selection, expandable and tree rows, fixed columns, pagination.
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
    rowLabel: { type: string | function }
    caption: { type: string }
    stack: { type: boolean | string, values: [sm, md, lg, xl] }
  slots: [bodyCell, headerCell, emptyText, expandedRowRender]
  events: [change, expand, expandedRowsChange, 'update:expandedRowKeys']
states: [loading, empty, row-hover, row-selected, column-sorted]
keyboard:
  - { keys: [Tab], action: 'reaches the sort button of each sortable header, then the checkboxes and buttons of the rows' }
  - { keys: [Enter, Space], action: 'on a sort button, sorts ascending, then descending, then not at all' }
  - { keys: [Space], action: 'on a row checkbox, selects the row' }
aria:
  role: table
  attributes: [aria-sort, aria-selected, aria-expanded, aria-label]
motion: []
footprint: { width: fluid, height: 'header and rows 39px small (8px padding), 47px middle (12px 8px), 55px large (16px); 32px selection column, 48px expand column; empty body 151px small (simple empty, 32px margins)' }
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
---

# Table

Columns, data and events are plain objects and arrays.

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
`sortDirections`, `customRender({ text, record, index, column })`, `responsive` (screens the column shows on),
`className` and `numeric`. `numeric: true` marks a column of numbers: its header and body cells are aligned to the
end of the line and its body cells use digits of one width; an `align` on the column wins over that alignment. The
sort carets of an end-aligned header sit before the label, so the label stays on the edge. A column with `children` is a header group: it spans its columns, which can be groups again, and the
body draws the leaves (a leaf inside a group can sort too). A cell shows the `bodyCell` slot when the slot renders something for that column, otherwise
`customRender`, otherwise the value at `dataIndex`.

## In a narrow box

A table with many columns does not fit a phone, a drawer or the half of a split view. Two opt-in settings change it with the width of **its own box**, not of the
window. They are in Vue, React and Blade, and start with the release after 2026.12.27.

```vue
<i-table
  stack
  caption="Members"
  :columns="[
    { title: 'Name', dataIndex: 'name', sorter: true },
    { title: 'Email', dataIndex: 'email', fold: 'lg' },
    { title: 'Group', dataIndex: 'group' },
    { title: 'Actions', key: 'actions', label: false },
  ]"
  :data-source="rows"
  row-key="id"
/>
```

- **`stack` on the table.** Below the size every record is a block: the first column names it, and each other cell stands on a line with its label. `true` is `sm`.
  The sizes are `sm` 576px, `md` 768px, `lg` 992px and `xl` 1200px. The header becomes a line with the select-all box and the sort buttons, or leaves the screen
  when it has neither.
- **`fold` on a column** (`md`, `lg` or `xl`). Below the size its cell leaves the column and stands under the row, with its label. The other columns stay a table.
  It needs CSS subgrid (Chrome 117, Safari 16, Firefox 71); an older browser keeps every column and scrolls. A table with header groups does not fold.
- **`label` on a column** names the value there. Left out, it is the `title` when that is text; a title that is a function, an element or a `headerCell` slot needs a
  `label`. `false` gives the cell the whole line, for buttons. The first column has a label only when it is given one.
- **`caption`** names the table for a screen reader.

Every cell is on the page once, whatever the width: only CSS changes. A control, a form field, the selection, the order, the page and the focus therefore stay as they
are while the box is resized, and a server render is right before any script runs. The table writes the ARIA roles of a table, because a browser may drop them when
the display changes. An empty cell takes no line in a stacked record.

- The box of the table is a CSS container (`container-type: inline-size`), so its content does not give it a width. In a parent that is as wide as its content, such
  as a flex row, give it one (`flex-1`, `w-full`).
- Labels are 7.5rem wide; `--ispa-table-label` on the table or a parent changes it.
- `fixed` columns and `scroll.x` only count while the table is drawn as a table.
- In Vue, `responsive` on a column still hides it by the width of the window, and its values are then nowhere on the page. Prefer `fold`.
- In Blade the tracks of folded columns are a `style` attribute, so a Content-Security-Policy that refuses style attributes allows `stack` and not `fold`.
- The styles come from the tokens (`tokens.css`) in Vue and Blade and from `table.css` in React: update them together with the component.

## Cells in Blade

`@ispaCell('key') ... @endIspaCell` inside the tag is the `bodyCell` slot of one column: any Blade, drawn for every row with `$record`, `$value` and `$index`, and with the variables of the
page. `{{ }}` escapes as everywhere. Outside the tag of a table it is an error. It wins over the `cells` prop, functions by column key whose result is escaped unless it is `Htmlable`, as a view is.

## Server pages in Blade

`data-source` takes a Laravel paginator as it is, and its items are the rows.

```blade
<x-ispa::table row-key="id" :columns="$columns" :data-source="$posts" />
```

A `LengthAwarePaginator` (`paginate()`) also gives the total, the page size, the current page and the name of the page parameter, so `pagination` can
be left out. A key that `pagination` does give wins, and `false` draws none. A `Paginator` or a `CursorPaginator` (`simplePaginate()`,
`cursorPaginate()`) has no total: the table draws the rows and no page numbers, and `{{ $posts->links() }}` under it gives previous and next.
This starts with 2026.12.26; before it, pass `$posts->items()` with `total` and `pageSize`.

## Behaviour

- **Pagination.** Ten records a page unless `pagination` is `false`. With a `total` above the number of records
  (a server page), the records are shown as they are; otherwise the page is cut from the records. The pagination is
  hidden when there is nothing to page. `pagination.keepOnResize` says what stays after a new page size, as in the
  [pagination](pagination.md). Its size follows the table (`xs` for small and middle).
- **Change event.** `change(pagination, filters, sorter, { action, currentDataSource })` on a page, page size or
  sort change, with `sorter = { column, columnKey, field, order }`. `pagination.onChange(page, pageSize)` is called
  too.
- **Sorting.** A click on a sortable header, or Enter/Space on its sort button, cycles ascend, descend, none.
  `sorter: true` does not sort the records: the server does. A sort from a later page goes back to page 1.
- **Selection.** `rowSelection.selectedRowKeys` keeps keys of other pages, so a selection survives a page change;
  `onChange(keys, rows)` reports rows from every page seen. The header box selects the enabled rows of the page.
- **Row key.** `rowKey` names the field (or, in Vue, is a function) that identifies a record. Set it whenever rows can be
  selected, expanded, sorted or paged: without it the position over all pages is the key (`0-1` for a child in a tree), and
  a position belongs to another record after a sort or a reload.
- **Header keys.** The sort button sits beside the header text, so a field in the `headerCell` slot keeps its keys.
- **Row names.** `rowLabel` (a field or a function) names a row on its checkbox and expander; without it the text of
  the first column is used.
- **Cut cells.** A cell of an `ellipsis` column that is cut can take the focus; it then wraps to show its whole text.
- **Expansion.** The `expandedRowRender` slot adds a 48px expand column. Records with `children` are tree rows,
  indented 15px a level, with the expand button in the first column.
- **Fixed columns** are sticky; a shadow shows on the edge while the table is scrolled. A control that gets the focus is scrolled out from behind them, by
  `scroll-padding` as wide as the fixed columns of each side, and the table stays where it is for a control in a fixed column. Without a script, Blade uses
  the pixel widths of the columns. The sides are those of the screen, also from right to left. A page that makes cells sticky itself, as in an adapter
  without `fixed`, sets the scroll padding itself.
- **Empty.** `i-empty` in its simple look with 32px margins, the
  `locale.emptyText` text, or the `emptyText` slot.
- **Loading.** While `loading` shows the spinner, the table stays in place, dimmed and `inert`: nothing in it takes a
  click or the focus, and the focus leaves a row that had it. A page that returns the focus to a row after a reload does
  so once `loading` is off again.

Not supported (no admin page used them): column filters, `bordered`, `summary`, `title` and `footer`.
Column elements in the slot are not supported; write `columns`.

## Expressive

Under `data-motion="expressive"` a row tint fades in and out (`transition-colors`, 100ms; 150ms for a selected row), and the active sort caret turns in (`animate-caret-turn`, 240ms, `rotate` only). While `loading`, the table shows skeleton rows in place of the spinner overlay: one page of them, at most ten, hidden from assistive technology, with `aria-busy` on the table. Without the switch the spinner overlay stays. No `backdrop-blur` is used anywhere in the table, so scrolling a long page does not repaint every row.
