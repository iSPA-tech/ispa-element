---
title: Act on selected rows
summary: Select rows, confirm once and keep the selection when it fails.
en: [bulk actions, row selection, select multiple rows, batch delete, archive selected]
vi: [chọn nhiều dòng, thao tác hàng loạt, chọn nhiều bản ghi]
vue: [alert, button, popconfirm, table]
react: [alert, button, popconfirm, table]
no_blade: No Blade version was written: the Blade patterns cover full-page requests only.
group: Data management
---

## Dependencies

- Props: `list()`, `archive(ids)`.
- The rows are all on one page. With server pages, decide whether the selection is per page.

## Behaviour

- The button is off with nothing selected; one request per confirmation.
- Success removes the rows and clears the selection; failure keeps both.

## Accessibility

- The count is announced. Vue names each row box with `row-label`; React 2026.12.22 has no such prop.

## Common mistakes

- Selecting by row position: set the row key.
- Clearing the selection before the server answered.
