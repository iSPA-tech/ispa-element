---
title: A range or time still being chosen when the form is sent
summary: Save commits a complete choice and refuses half of one.
en: [range draft at submit, incomplete range, unconfirmed choice, save while the picker is open, press outside the picker, cancel a picker]
vi: [khoảng ngày đang chọn dở, chưa bấm ok đã lưu, chọn dở khi gửi form, chỉ chọn một đầu khoảng]
group: Forms
---

## Dependencies

- Pickers with an **OK** button: range with `show-time`, time range, date with `show-time`, time. From 2026.12.25, every web adapter.

## Behaviour

- A submit, Enter, Tab away, or a press anywhere outside (also the empty page) commits a complete and valid choice before the press does its work.
- Half a pair stays, marked invalid with the reason, and the form is not sent.
- Only Escape restores the old value. A scroll by touch does nothing.
- A page without a form saves only while the reason is empty: `textError` (Vue), `onTextError` (React), `ontexterror` (Svelte), `ispa:text-error` (HTML, Astro), `text-error` (Blade).

## Accessibility

- The reason is under the field and is its message; the field that stops the submit gets the focus.

## Common mistakes

- A Cancel button of the page that only closes: a press on it commits first, so write the old value back.
- Expecting a check with `formnovalidate`: the event comes, the pickers are not asked. `form.submit()` raises no event at all. The server checks both.
