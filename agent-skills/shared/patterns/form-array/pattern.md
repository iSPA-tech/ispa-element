---
title: A form with a list of rows
summary: Add, remove and reorder checked rows.
en: [form array, dynamic form, repeatable fields, add remove rows, reorder rows, field list]
vi: [danh sách dòng trong form, thêm xoá dòng, trường lặp lại, biểu mẫu nhiều dòng, sắp xếp dòng]
vue: [button, form, form-item, input]
react: [alert, button, form-item, input]
no_blade: No Blade version was written: rows that are added and moved need state in the page.
group: Forms
---

## Dependencies

- Props: `initial` (the rows at the start) and `save(values)`, which rejects when it fails.
- React: no form component, so the checks are in the file. In the releases after 2026.12.27, `useIspaForm` names a field in a row `rows.0.name` and can hold the rows and their rules.

## Behaviour

- Each row has a `key` of its own, never the index. A message stays with its row when the row moves or another one is removed.
- Each row needs a name. The list needs one to five rows with different names.
- The message of the list stands at the "Add guest" button and follows the edits after the first submit.
- A submit that a rule refuses sends nothing. `save` gets the rows without their keys, in the order on screen.

## Accessibility

- After adding, the new field has the focus. After removing, the field of the next row, or else the "Add guest" button.
- After moving, the focus stays with the moved row, and a polite status says its new place.
- A refused submit focuses the first field in error, or the "Add guest" button for the list.

## Common mistakes

- `:key="index"` (React: `key={index}`): the message and the typed text then stay at the place, not with the row.
- Buttons without a type that submit the form. `IButton` is `type="button"` unless you say otherwise.
- Vue: a row rule named `rows.name`. The name of a field in a row is a path: `['guests', index, 'name']`.
- Leaving the focus on a button that was removed or disabled.
