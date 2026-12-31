---
title: Edit a cell of a table in place
summary: One cell saves on Enter or blur; a failure keeps the text.
en: [editable cell, inline edit, edit in table, edit in place, save on blur, rename in a list]
vi: [sửa trực tiếp trong bảng, sửa ô trong bảng, sửa tại chỗ, lưu khi rời ô, đổi tên nhanh]
vue: [alert, button, editable-text, table]
react: [alert, button, editable-text, table]
no_blade: No Blade version was written: the Blade patterns cover full-page requests only.
group: Data management
---

## Dependencies

- Props: `list()` and `save(id, name)`; `save` rejects when it fails.
- The library's editable text does the field itself: Enter, blur, Escape, the lock while saving and the focus.

## Behaviour

- Enter or leaving the field saves; an unchanged text sends nothing. Escape puts the old text back.
- A failed save keeps the typed text in the open field with the reason. An empty text is refused.
- One save for a record at a time, also after the table was reloaded while one was running.
- A list that answers after a save does not put the old text back.

## Accessibility

- The pencil and the field are named after the record. After Enter or Escape the focus is on the pencil of the cell; after leaving the field it stays where the person went.

## Common mistakes

- Keeping the "saving" flag only inside the cell: a reload draws a new cell, and a second save overtakes the first.
- Writing the answer of an older list over a newer edit.
- A narrow column: the open field then shows a few letters. Give the text a minimum width; the table scrolls.
- Showing the new text before the server said yes and dropping the typed text on failure.
