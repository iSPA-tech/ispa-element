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
- The Vue file needs the release after 2026.12.22, the first one whose `IForm` has `setFieldErrors(errors, values?)`. With 2026.12.22 or older, pass `validate-status` and `help` to the items, keep each message with the value that was sent, and hide it when the value differs.

## Behaviour

- A message leaves when its value changes. In React it returns if the old value is typed again; in Vue it does not.
- Vue: errors for a field that was edited, or for a form that was submitted again or reset, come back in `stale` and are not shown. The file then asks to save again.
- Errors of keys without a field go into the summary (Vue: `unknown`).
- Other failures show a general message.

## Accessibility

- The first field in error gets the focus (Blade: the summary heading), with `aria-invalid` and the message as its description.

## Common mistakes

- Calling `setErrors` or `setFieldError`: the method is `setFieldErrors`, in Vue only. `lookup show form --notes` says whether the installed version has it.
- Handing over a copy of the values (`{ ...values }`), or not reading `unknown` and `stale`: the person then sees nothing.
- Keying rows by their index: give them the id, so that a message goes with its row.
- Calling `resetFields` after a refusal: the person loses the input.
- Keeping the server message after the value changed.
