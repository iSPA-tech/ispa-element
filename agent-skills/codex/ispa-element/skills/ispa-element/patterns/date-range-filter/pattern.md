---
title: Filter by a date range
summary: Filter a list by first and last day, sent as calendar days.
en: [date range filter, filter by date, from to date, choose date range]
vi: [lọc theo khoảng ngày, chọn khoảng ngày, từ ngày đến ngày]
vue: [alert, button, empty, range-picker, spin]
react: [alert, button, empty, range-picker, spin]
no_blade: No Blade version was written: the Blade patterns cover full-page requests only.
group: Dashboard
---

## Dependencies

- Prop: `load({ from, to }, signal)` with `YYYY-MM-DD` strings or `null`.
- Vue: `value-format="YYYY-MM-DD"`. React: the picker gives `Date` objects and the file formats them in local time.

## Behaviour

- Clearing the picker loads everything. The newest request wins.

## Accessibility

- Both inputs have names from their placeholders; the group has a label; the result count is announced.
- Known in the 2026.12.22 popup (library, not this file): the month and year buttons have an `aria-label` without their visible text, and axe reports the contrast of a cell in Vue.
- Typed days leave the popup open until a press outside or Tab.
- Vue: text that is no date stays in its field with a message, and the filter keeps the last accepted range. React does the same from 2026.12.25; before, it put the old day back without a message.

## Common mistakes

- `toISOString().slice(0, 10)`: it is the UTC day.
- Passing `Date` objects to the API and letting each layer pick a time zone.
