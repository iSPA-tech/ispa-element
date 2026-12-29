---
title: Create or edit a record in a dialog
summary: One dialog for new and existing records, which never drops unsaved input without asking.
en: [create edit record, edit dialog, crud, create record, update record, unsaved changes, form in a modal]
vi: [thêm sửa bản ghi, hộp thoại sửa, form trong hộp thoại, chưa lưu, tạo mới và cập nhật]
vue: [alert, button, form, form-item, input, modal, spin]
react: [alert, button, form-item, input, modal, spin]
no_blade: No Blade version was written: the Blade patterns cover full-page requests only.
---

## Dependencies

- Props: `list()`, `load(id, signal)`, `save(person)`; `save` rejects when it fails.
- React: no form component, so the checks are in the file.

## Behaviour

- Edit loads the record when the dialog opens; an answer for a record that is no longer open is ignored.
- Cancel, the close button, Escape and a press outside close an unchanged record and ask first for a changed one. A reload of the page asks too while there are changes.
- Save sends one request however often it is pressed; while it runs the dialog stays. A failed save keeps the text and says so.
- A list that does not load says so and offers Retry. After a successful save it says that the record was saved.
- A failed load of one record offers Retry. Field errors of the server: see `server-errors`.

## Accessibility

- The first field gets the focus once it exists; closing returns it to the button that opened the dialog.
- Each Edit button has the name of its record.

## Common mistakes

- Closing on Cancel without comparing with the loaded values.
- Loading the list again inside the `try` of the save: its failure is then reported as a failed save, or not at all.
- A save button that only shows `loading`: also return early while a save runs.
- React: render the discard dialog before the edit dialog, or the focus cannot leave.
