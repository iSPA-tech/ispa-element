---
title: Stop a form from being sent twice
summary: Send-once in Blade, a busy button in Vue and React.
en: [send once, double submit, submit twice, double click submit, prevent duplicate submit, busy state while saving, idempotency, form must not submit twice]
vi: [gửi hai lần, chặn gửi hai lần, bấm lưu hai lần, gửi trùng, nhấn đúp nút gửi]
group: Forms
---

## Dependencies

- Blade: `send-once` on `<x-ispa::form>`, from 2026.12.25. It needs the Alpine plugin.
- Vue and React: `loading` on the submit button.

## Behaviour

- Blade: the first submit goes, the next ones are stopped until the page is replaced, by click, Enter, another button or `requestSubmit()`. The pressed button keeps its `name` and `value`. `send-once="5000"` opens the form again after that time, for a download or a 204.
- Blade, a form that the page sends itself: `x-on:submit.prevent="$dispatch('ispa-send-wait', save($el))"` holds it until the promise settles; `ispa-send-again` opens it at once.
- Vue and React: while a submit button has `loading`, the form is not sent again. Set it when the request starts, clear it when the request ends, and return early from the save while one runs.

## Accessibility

- No button is disabled, so the focus stays. A held Blade form has `data-sending` for a style.

## Common mistakes

- Disabling the button by hand: its `name` and `value` leave the request.
- Calling `form.submit()` in a script: use `form.requestSubmit()`. A button with `formnovalidate` is held like any other.
- Relying on it for a payment or an order: `form.submit()` in a script is neither stopped nor counted, and a second tab or a repeated request still arrives twice. The server has to refuse the duplicate (unique index or idempotency key).
