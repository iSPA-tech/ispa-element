---
title: A table with a record detail dialog
summary: Open a record from a table, edit or delete it, and keep the focus when its row is gone.
en: [record detail, master detail, view record, detail dialog, row details, open a record from a table]
vi: [xem chi tiết bản ghi, chi tiết dòng trong bảng, danh sách và chi tiết, hộp thoại chi tiết, mở bản ghi từ bảng]
vue: [alert, button, form, form-item, input, modal, popconfirm, table]
react: [alert, button, form-item, input, modal, popconfirm, table]
no_blade: No Blade version was written: the Blade patterns cover full-page requests only.
---

## Dependencies

- Props: `list()`, `save(person)` and `remove(id)`; `save` and `remove` reject when they fail.
- The table shows what `list` gives. To load more of a record when it opens, and to ask before unsaved input is dropped, see `create-edit-dialog`.
- React: no form component, so the checks are in the file.

## Behaviour

- One dialog shows the record, and turns into its form with Edit. Cancel goes back without a change.
- While the form has changes, Escape, the close button and a press outside do not close the dialog; it says to save or cancel.
- Delete asks first. A failed save or delete keeps the dialog and says so.
- After a delete the dialog closes and the row leaves the table.

## Accessibility

- Closing returns the focus to the button of the row.
- When that row is gone, the focus goes to the button of the next row, else of the one before it, else to the heading.
- After Edit the first field has the focus; back in the view it is on Edit.
- Each Open button has the name of its record.

## Common mistakes

- Moving the focus right after `open = false`: the dialog still has it. Use `after-close` (React: `onAfterOpenChange`).
- Leaving the focus to the dialog after a delete: the button it would return to is gone.
- A table without `row-key`: a button then belongs to another record after a delete.
