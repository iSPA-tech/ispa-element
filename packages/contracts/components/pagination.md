---
id: pagination
status: beta
summary: Page numbers with previous and next buttons, an optional page size select and an optional total text.
anatomy: [root, total, prev, item, jump-prev, jump-next, next, size-changer, simple-input]
api:
  props:
    modelValue: { type: number }
    pageSize: { type: number, default: 10 }
    total: { type: number, default: 0 }
    size: { type: string, default: base, values: [base, xs] }
    showSizeChanger: { type: boolean }
    pageSizeOptions: { type: array, default: ['10', '20', '50', '100'] }
    showLessItems: { type: boolean, default: false }
    simple: { type: boolean, default: false }
    showTotal: { type: function }
    disabled: { type: boolean, default: false }
  slots: []
  events: ['update:modelValue', 'update:pageSize', change, showSizeChange]
states: [item-hover, item-active, item-disabled, disabled]
keyboard:
  - { keys: [Tab], action: 'move between the page buttons' }
  - { keys: [Enter, Space], action: 'go to the focused page, or jump five (three with showLessItems) pages' }
  - { keys: [Enter], action: 'in simple mode, go to the typed page' }
aria:
  role: navigation
  attributes: [aria-current, aria-label, aria-disabled]
motion: []
footprint: { width: fluid, height: '32px base, 24px xs' }
strings:
  ispa.pagination.label: Pagination
  ispa.pagination.prev: Previous Page
  ispa.pagination.next: Next Page
  ispa.pagination.prev5: Previous 5 Pages
  ispa.pagination.next5: Next 5 Pages
  ispa.pagination.prev3: Previous 3 Pages
  ispa.pagination.next3: Next 3 Pages
  ispa.pagination.perPage: / page
  ispa.pagination.pageSize: Page size
depends_on: [select, select-option]
gate: [light, dark, 375px, keyboard, axe, no-console-errors]
replaces:
  antd: a-pagination
  props: { current: modelValue, pageSize: pageSize, total: total, size: size, showSizeChanger: showSizeChanger, pageSizeOptions: pageSizeOptions, showLessItems: showLessItems, simple: simple, showTotal: showTotal, disabled: disabled }
  events: { change: change, showSizeChange: showSizeChange }
  values:
    size: { small: xs, default: base, middle: base }
  unsupported: [responsive, showQuickJumper, hideOnSinglePage, itemRender, defaultCurrent, defaultPageSize, totalBoundaryShowSizeChanger, showTitle, locale]
---

# Pagination

`v-model` (`v-model:current`) is the page, starting at 1; `v-model:page-size` is the page size.

```vue
<i-pagination v-model="page" v-model:page-size="perPage" :total="total" show-size-changer size="small" @change="load" />
```

`change(page, pageSize)` fires when the page or the page size changes. `showSizeChange(current, size)` fires
when the size changes. `size="small"` becomes `xs` (24px items); the default is `base` (32px).

The size changer is shown when `showSizeChanger` is true, or when it is left out and `total` is above 50, as in
ant-design. It is an `i-select` with the `pageSizeOptions` and "N / page" labels; a page size that is not in the
list is added to it. `showTotal(total, [from, to])` returns the text before the pages.

`showQuickJumper` is not supported (no page used it).

## Page list

Up to seven pages are all shown (five with `showLessItems`). With more, the list keeps the first and last page,
the current page and two pages on each side (one with `showLessItems`), and a "..." button that jumps five pages
(three with `showLessItems`). With 20 pages: page 1 shows `1 2 3 4 5 ... 20`, page 6 shows `1 ... 4 5 6 7 8 ... 20`,
page 20 shows `1 ... 16 17 18 19 20`.

## Behavior

- A new page size keeps the current page, limited to the last page of the new size (as ant-design 4.2.6). It emits
  `update:pageSize`, then `update:modelValue` if the page changed, then `showSizeChange`, then `change`.
- Clicking the current page emits nothing. The current page has `aria-current="page"`.
- `simple` shows previous, an input with the page, "/ total" and next. Enter goes to the typed page.

## Expressive

Under `data-motion="expressive"` a ring slides to the current page (`translate`, `duration-base`) and replaces the page's own ring. The indicator is rendered only while the switch is on and the OS does not ask for reduced motion; it is not used in `simple` mode.
