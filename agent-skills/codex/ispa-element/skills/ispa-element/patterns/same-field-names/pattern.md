---
title: Several forms with the same field names
summary: Blade: form-key keeps old input and errors in the form that was sent.
en: [same field name, several forms on one page, form per table row, old input, every form shows the same error, form-key, error bag, laravel shows the error at the right form]
vi: [trùng tên field, nhiều form trùng field, nhiều form trên một trang, dữ liệu cũ, form nào cũng hiện lỗi, laravel hiển thị lỗi đúng form]
group: Forms
---

## Dependencies

- Blade, from 2026.12.25. The controller stays as it is, but it has to redirect with the input, as `$request->validate()` does.

## Behaviour

- Laravel keeps errors in bags and old input in one flat list, so a named bag (`validateWithBag`) does nothing for `old()`.
- `<x-ispa::form :form-key="'reject-'.$row->id">` posts the key as `_ispa_form`. After a refusal only that form shows errors, summary and typed values. Field names do not change.
- `error-bag="name"` names the bag the form reads; alone it keeps errors apart, not input.
- A dialog around the form: `:open="\IspaTech\Element\Blade\Support::refused('reject-12')"`.

## Accessibility

- The ids of the messages differ from form to form.

## Common mistakes

- A random key, or one that changes after the redirect: nothing is shown.
- `back()->withErrors()` without `withInput()`.
- A field outside the tag of its form (`form="id"`, or in the slot of a wrapper): it does not know the key.
- `old()` and `$errors` in the page's own markup are still Laravel's and shared.
