---
title: Create or edit a record in a dialog
summary: One dialog to add and edit; asks before input is lost.
en: [create edit record, edit dialog, crud, create record, update record, unsaved changes, form in a modal, server errors in a dialog]
vi: [thêm sửa bản ghi, hộp thoại sửa, form trong hộp thoại, chưa lưu, tạo mới và cập nhật]
vue: [alert, button, form, form-item, input, modal, spin]
react: [alert, button, form-item, input, modal, spin]
blade: [alert, button, form, form-item, input, modal]
group: Forms
---

## Dependencies

- Props: `list()`, `load(id, signal)`, `save(person)`; `save` rejects when it fails, with `{ errors: { field: [text] } }` for values that the server refuses.
- Vue: `setFieldErrors` of the form, from 2026.12.24.
- React: no form component, so the checks are in the file.
- Blade: needs 2026.12.25 or newer, for `form-key`, `send-once` and `opener`. `person` is a record that the page has loaded, so there is nothing to load or to retry.

## Behaviour

- Edit loads the record when the dialog opens; an answer for a record that is no longer open is ignored.
- Cancel, the close button, Escape and a press outside close an unchanged record and ask first for a changed one. A reload of the page asks too while there are changes.
- Save sends one request however often it is pressed; while it runs the dialog stays. A failed save keeps the text and says so.
- A list that does not load says so and offers Retry. After a successful save it says that the record was saved.
- A failed load of one record offers Retry.
- Blade: a refused request comes back with its dialog open, the typed values and the messages; the other dialogs of the page show neither. `send-once` lets one request through. It does not replace a check on the server.
- What the server refuses stands at its field and leaves when the value changes. Errors without a field are in the alert above the form.

## Accessibility

- The first field gets the focus once it exists; closing returns it to the button that opened the dialog.
- After a save the row can be gone, because it no longer matches the list. The focus then goes to the row that took its place, else to the heading. After a refusal it goes to the first field in error (Blade: to the heading of the summary). In Blade a save loads the page again: say what was saved in a `status`.
- Each Edit button has the name of its record.

## Common mistakes

- Closing on Cancel without comparing with the loaded values.
- Loading the list again inside the `try` of the save: its failure is then reported as a failed save, or not at all.
- A save button that only shows `loading`: also return early while a save runs.
- Checking only for `document.body` after a row is gone: the dialog puts the focus on what stands around its button, which is no control.
- One dialog for each record: one is enough, and a new record is the same dialog without an id. Do not build a general form generator for it.
- Blade: several forms with a field `name` and no `form-key`: a refused one fills all of them.
- React: render the discard dialog before the edit dialog, or the focus cannot leave.
