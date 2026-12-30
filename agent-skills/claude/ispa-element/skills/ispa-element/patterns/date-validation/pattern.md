---
title: Validate a date and a date range in a form
summary: Required, not in the past, end after start, and typed text that is no date is never sent.
en: [date validation, date field rules, invalid date, end date after start date, no past date, date picker in a form]
vi: [kiểm tra ngày, ngày không hợp lệ, ngày kết thúc sau ngày bắt đầu, không chọn ngày quá khứ, ràng buộc ngày tháng]
vue: [alert, button, date-picker, form, form-item, range-picker]
no_react: React has no form component, and its date pickers put the last accepted value back without a message, so a page cannot tell that typed text was refused.
no_blade: No Blade version was written: check the dates with the rules of the Laravel request.
---

## Dependencies

- Props: `save(values)`, which rejects when it fails, and an optional `initial` value of a saved record.
- From the release after 2026.12.23. With an older version, a form sends the last accepted date while the field still shows the refused text.

## Behaviour

- The values are `YYYY-MM-DD` texts (`value-format`), so they are compared and sent as they are, without a time zone.
- Text that is no date, a day that does not exist and a past day stay in the field with the reason. The model keeps the last accepted value, and nothing is sent.
- `finish` gets `{ delivery: 'YYYY-MM-DD', stay: ['YYYY-MM-DD', 'YYYY-MM-DD'] }`.
- `finishFailed` gets `{ values, errorFields: [{ name, errors }], outOfDate }`. The file lists the reasons above the form. With `outOfDate` the form gave up: submit again.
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
