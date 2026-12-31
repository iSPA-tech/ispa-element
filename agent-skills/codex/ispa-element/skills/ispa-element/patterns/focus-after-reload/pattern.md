---
title: Focus after a page reload
summary: Blade: a dialog open after a reload names its opener.
en: [focus after reload, focus after redirect, return focus to the opener, dialog open after validation error, opener]
vi: [focus sau khi tải lại trang, mất focus sau reload, mở lại hộp thoại sau lỗi validate, trả focus về nút mở]
group: Navigation
---

## Dependencies

- Blade: `opener` on `<x-ispa::modal>` and `<x-ispa::drawer>`, from 2026.12.25.

## Behaviour

- `<x-ispa::modal id="add" :open="Support::refused('add')" opener="add-button">` around a form with `form-key="add"`: on close the focus goes to the control with that id. A dialog that a press opened still returns it to what was pressed.
- A refused form with `error-summary` takes the focus to the summary.

## Accessibility

- Close the dialog with Escape after a reload and check where the focus is.

## Common mistakes

- A handler on `ispa-after-close` that moves the focus by hand; `opener` does that.
