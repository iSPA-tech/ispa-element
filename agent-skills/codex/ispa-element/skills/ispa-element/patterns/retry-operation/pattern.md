---
title: Retry a failed load or send
summary: Shows what failed, repeats it, and never sends twice.
en: [retry failed operation, retry button, try again after error, pending state, failed save, idempotency key, resend, prevent double send on retry]
vi: [thử lại thao tác lỗi, gửi lại, nút thử lại, trạng thái đang gửi, gửi lỗi, tránh gửi hai lần khi thử lại]
vue: [alert, button, empty, skeleton, tag]
react: [alert, button, empty, skeleton, tag]
no_blade: No Blade version was written: a Blade page repeats an action with a new request; use `send-once` on its form.
group: User interaction
---

## Dependencies

- Props: `load(signal)` returning `{ id, label, detail? }`, and `send(id, key)` that rejects with `{ message }`.
- `key` comes from `crypto.randomUUID()`, which needs HTTPS or `localhost`.
- The server has to store the key and answer a repeat with the first result. Without that a send whose answer was lost can happen twice.

## Behaviour

- One request per row at a time: a second press while it runs does nothing. Other rows stay usable.
- A failed row says so in words, gives the reason and offers Retry with the same key. The key is dropped after success.
- A list that does not load offers Retry; a failed reload keeps the rows.

## Accessibility

- Every action names its row. The button keeps the focus while it waits; when it is replaced by "Sent", the focus goes there.
- A status line counts what was sent and what was not.

## Common mistakes

- A new key for every attempt: the server then cannot recognise a repeat.
- Retrying by itself a request that changes data, with no key.
- A toast as the only sign of a failure: it is gone before the person acts.
- Disabling the whole list while one row is sent.

## Known limits

- The states live in the component: after a reload the list has to say what was already sent.
- For the states of a list alone see `list-states`; for field errors of a form see `server-errors`.
