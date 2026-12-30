---
title: Server validation errors in a form
summary: Show the errors of a 422 answer at their fields, with the typed values kept.
en: [server validation, 422 errors, laravel validation errors, field errors from api, error bag, server-validation]
vi: [lỗi từ máy chủ, lỗi kiểm tra dữ liệu, hiển thị lỗi 422, lỗi theo trường]
vue: [alert, button, form, form-item, input]
react: [alert, button, form-item, input]
blade: [alert, button, form, form-item, input]
---

## Dependencies

- Prop: `save(values)` rejecting with `{ message, errors: { field: [text] } }`. Blade: the error bag of `$request->validate()`.
- Vue 2026.12.22 has no method that sets field errors: the file passes `validate-status` and `help` to the items. A `setFieldErrors` method exists only as a prototype, not released.

## Behaviour

- A message leaves when its value changes and returns if the old value is typed again.
- Errors of keys without a field go into the summary.
- Other failures show a general message.

## Accessibility

- The first field in error gets the focus (Blade: the summary heading), with `aria-invalid` and the message as its description.

## Common mistakes

- Calling a `setErrors` method that the released form does not have.
- Calling `resetFields` after a refusal: the person loses the input.
- Keeping the server message after the value changed.
