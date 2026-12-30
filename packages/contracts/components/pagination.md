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
    keepOnResize: { type: string, values: [item, page] }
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
footprint: { width: fluid, height: '32px base, 24px xs (32px on a touch device)' }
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
---

# Pagination

`v-model` (`v-model:current`) is the page, starting at 1; `v-model:page-size` is the page size.

```vue
<i-pagination v-model="page" v-model:page-size="perPage" :total="total" show-size-changer size="small" @change="load" />
```

`change(page, pageSize)` fires when the page or the page size changes. `showSizeChange(current, size)` fires
when the size changes. `size="small"` becomes `xs` (24px items); the default is `base` (32px).

On a touch device (`pointer: coarse`) the `xs` buttons and step arrows are 32px, and the page size select and the page field
of `simple` are as high. With a mouse they stay 24px.

The size changer is shown when `showSizeChanger` is true, or when it is left out and `total` is above 50. It is an `i-select` with the `pageSizeOptions` and "N / page" labels; a page size that is not in the
list is added to it. `showTotal(total, [from, to])` returns the text before the pages.

`showQuickJumper` is not supported (no page used it).

## Page list

Up to seven pages are all shown (five with `showLessItems`). With more, the list keeps the first and last page,
the current page and two pages on each side (one with `showLessItems`), and a "..." button that jumps five pages
(three with `showLessItems`). With 20 pages: page 1 shows `1 2 3 4 5 ... 20`, page 6 shows `1 ... 4 5 6 7 8 ... 20`,
page 20 shows `1 ... 16 17 18 19 20`.

## Behavior

- `keepOnResize` says what stays after a new page size: `item`, the first item on screen, or `page`, the number of the page
  while it exists. Neither goes past the last page, and with no items the page is 1. With `item`, 10 to 50 and back to 10 does
  not always return to the page the reader came from.

  | Adapter | Left out | Example: page 5 of 95 items, 10 to 20 a page |
  |---|---|---|
  | Vue | `item` | Page 3, which holds item 41 |
  | React, Svelte, React Native, Flutter | `page` | Page 5, which starts at item 81 |
  | Blade | Page 1 | Page 1 |
  | Astro, HTML | There is no size select | |

- **Vue.** A new page size keeps the first item on screen: the page is the one that holds it. This is the default of Vue alone.
- What a new size reports. Load the records once, from the last call of the list:
  - **Vue** emits `update:pageSize`, then `update:modelValue` if the page changed, then `showSizeChange`, then `change`. Only
    `change` is meant for loading.
  - **React, Svelte and React Native** report both in one `onChange(page, pageSize)`.
  - **Flutter** calls `onPageSizeChanged`, then `onChanged` if the page changed, both before the next build. Keep the page and
    the size in two fields and load after both. In Flutter the option is the enum `IPaginationKeep`.
  - **Blade** sends one GET request with the new size. It leaves the page out, which is page 1. With `keep-on-resize` it sends
    the page too, which Alpine fills in; without JavaScript that is page 1.
  - The size that is already on reports nothing.
- `ITable` takes `keepOnResize` in its `pagination` object, except in Flutter, whose table has no size list.
- Clicking the current page emits nothing. The current page has `aria-current="page"`.
- When the page buttons do not fit on one line, the simple form is drawn.
- Previous, the pages and next stay on one line. When the total does not fit beside them it takes a line of its own, and the
  size select wraps as a whole. This measure and the simple form for a narrow place are in Vue; the other web adapters wrap
  item by item.
- `simple` shows previous, an input with the page, "/ total" and next. Enter goes to the typed page; a page that does not
  exist goes to the nearest one, and text that is no number is dropped.
- A page past the end shows the last page. Nothing is emitted for it: the page's own value stays until the reader moves.
  A server that filters gets that old value too, so send page 1 with a new filter, and limit the page of the request to the
  last page: an address that a reader kept can name a page that is gone.

## Expressive

Under `data-motion="expressive"` a ring slides to the current page (`translate`, `duration-base`) and replaces the page's own ring. The indicator is rendered only while the switch is on and the OS does not ask for reduced motion; it is not used in `simple` mode.
