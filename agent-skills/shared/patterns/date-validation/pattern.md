---
title: Validate a date and a date range in a form
summary: Required, not past, end after start.
en: [date validation, date field rules, invalid date, end date after start date, no past date, date picker in a form, unreadable date, typed date, date picker sends the old date, old date is saved]
vi: [kiểm tra ngày, ngày không hợp lệ, ngày kết thúc sau ngày bắt đầu, không chọn ngày quá khứ, ràng buộc ngày tháng, ngày không đọc được, dữ liệu cũ, date picker gửi ngày cũ, lưu nhầm ngày cũ]
vue: [alert, button, date-picker, form, form-item, range-picker]
no_react: React has no form component. From 2026.12.25 its pickers keep refused text and stop the submit themselves; check other rules in your form code.
no_blade: No Blade version was written: check the dates with the rules of the Laravel request.
group: Forms
---

## Dependencies

- Props: `save(values)`, which rejects when it fails, and an optional `initial` value of a saved record.
- From 2026.12.24 in Vue, from 2026.12.25 in the other web adapters. With an older version, the old date is sent or comes back.

## Behaviour

- From 2026.12.25, in every web adapter a date or time that cannot be read stays in the field with the reason and stops the submit, also with `novalidate`. Without a form, watch `onTextError`, `ontexterror`, `ispa:text-error` or `text-error`. A button with `formnovalidate` skips this check but still raises `submit`, and the rules of a Vue form still run; `form.submit()` in a script skips everything.
- The values are `YYYY-MM-DD` texts (`value-format`), so they are compared and sent as they are, without a time zone.
- Text that is no date, a day that does not exist and a past day stay in the field with the reason. The model keeps the last accepted value, and nothing is sent.
- `finish` gets `{ delivery: 'YYYY-MM-DD', stay: ['YYYY-MM-DD', 'YYYY-MM-DD'] }`.
- `finishFailed` gets `{ values, errorFields: [{ name, errors }], outOfDate }`. The file lists the reasons above the form. With `outOfDate` the form gave up: submit again.
- In the releases after 2026.12.27, `input-formats` (`inputFormats`) names other ways to type a date, such as `['D/M/YYYY']`. Text that fits two of them as two different days is refused.
- `disabled-date` checks what a person picks or types, not what the page writes. The rules check that too, such as a saved date that has passed.
- The first and the last day of a stay must differ.

## Accessibility

- A refused submit focuses the first field in error. Each field has `aria-invalid` and its reason as its description.
- The reason also stands in an alert above the form.

## Common mistakes

- Checking only with `disabled-date`: a date that the page set is not checked.
- Saving in `@submit`: it comes before the checks. Save in `@finish`.
- `new Date('2026-03-01')` to compare: it is midnight UTC. Compare the texts.
- A required rule for a range without `type: 'array'`.
