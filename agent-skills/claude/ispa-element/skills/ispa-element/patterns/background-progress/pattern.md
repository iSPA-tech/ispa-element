---
title: Progress of a long operation
summary: A server job with progress, leave and return, cancel and a result notice.
en: [background operation progress, long running job, export progress, import progress, polling status, cancel job, job queue progress bar]
vi: [tiến độ tác vụ chạy nền, tác vụ dài, xuất dữ liệu, thanh tiến trình, hỏi trạng thái định kỳ, hủy tác vụ]
vue: [alert, button, progress]
react: [alert, button, progress]
no_blade: No Blade version was written: a Blade page would poll with a script of its own or reload.
group: User interaction
---

## Dependencies

- Props: `start()` returning `{ id }`, `status(id, signal)` returning `{ state, percent, message?, url? }` or `null`, and `cancel(id)`.
- The server runs the job in a queue and checks that the job belongs to the person who asks.

## Behaviour

- One status request at a time; the next is planned after the answer, so answers cannot arrive out of order. An answer to an older question is dropped.
- Polling stops when the component goes away and when the job ends. The id stays in `localStorage`, so returning or reloading picks the job up.
- A failed status request keeps the last progress, says so and asks again, more slowly.
- Cancel asks the server and then reads what happened: a job that finished first is shown as finished.

## Accessibility

- The progress bar has a name. The result is announced by a status region; the percentage is also text.

## Common mistakes

- `setInterval` with a slow server: requests pile up and an old answer overwrites a new one.
- A timer that goes on after the page was left.
- Keeping the job only in memory: a reload starts a second export.
- Telling the person it was cancelled before the server said so.

## Known limits

- One job of a kind at a time and one storage key; put the user id in the key on a shared computer.
- Nothing notifies a person who does not come back; send an e-mail or a notification from the server for that.
