---
title: Server validation errors in a form
summary: A 422 answer at its fields, values kept.
en: [server validation, 422 errors, laravel validation errors, field errors from api, error bag, server-validation, validation error, handle a 422 validation error]
vi: [lỗi từ máy chủ, lỗi kiểm tra dữ liệu, hiển thị lỗi 422, lỗi theo trường, lỗi validate, xử lý validation 422, lỗi 422]
vue: [alert, button, form, form-item, input]
react: [alert, button, form-item, input]
blade: [alert, button, form, form-item, input]
group: Forms
---

## Dependencies

- Prop: `save(values)` rejecting with `{ message, errors: { field: [text] } }`. Blade: the error bag of `$request->validate()`. From 2026.12.25, forms with the same field names need `form-key` (`pattern same-field-names`), `send-once` stops a second submit, and a dialog with the form takes `opener`.
- The Vue file needs 2026.12.24, the first release whose `IForm` has `setFieldErrors(errors, values?)`. With 2026.12.23 or older, pass `validate-status` and `help` to the items, keep each message with the value that was sent, and hide it when the value differs.

- In the releases after 2026.12.27: React has `useIspaForm`, whose `onSubmit(values, submission)` gives a 422 answer to `submission.setErrors(errors)`, and Blade has `$ispaErrors` for a form that a script sends.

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
