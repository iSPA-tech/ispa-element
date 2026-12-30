---
title: Table with pages from the server
summary: A table that asks the server for one page and shows only the newest answer.
en: [server side pagination, paginated table, remote pages, stale response, page size]
vi: [phân trang phía máy chủ, phân trang, bảng phân trang, đổi số dòng mỗi trang]
vue: [alert, button, pagination, table]
react: [alert, button, pagination, table]
blade: [button, empty, pagination]
---

## Dependencies

- Prop: `load({ page, pageSize }, signal)` answering `{ rows, total }`. Blade: rows, total and page from a Laravel paginator.

## Behaviour

- An older answer never replaces a newer one.
- A new page size starts at page 1. The components differ on their own: Vue keeps the first item in view, React keeps the page number. From the release after 2026.12.23, Blade goes to page 1 (before, it kept the page number), and `keepOnResize` (`item` or `page`) chooses; `lookup show pagination` says whether the installed version has it.
- A page past the end moves to the last page (Blade: a link to the first).
- A failed page keeps the rows and offers Retry.

## Accessibility

- Page buttons are reachable by keyboard; the current page has `aria-current`; the total is announced.

## Common mistakes

- React `ITable` has `sortOrder` in a column only from the release after 2026.12.23, and no page change of its own for a server: use `IPagination` beside it with `pagination={false}`.
- Relying on `AbortController` alone.
- Passing all rows as `data-source` and letting the table cut pages of server data.
