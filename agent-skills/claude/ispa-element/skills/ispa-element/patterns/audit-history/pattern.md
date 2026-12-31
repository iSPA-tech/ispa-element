---
title: History of changes, grouped by day
summary: Who changed what, before and after, with load more.
en: [audit history, activity log, change history, timeline of changes, who changed what, load more]
vi: [lịch sử thay đổi, nhật ký hoạt động, ai đã sửa gì, nhật ký hệ thống, tải thêm]
vue: [alert, button, empty, skeleton, timeline, timeline-item]
react: [alert, button, empty, skeleton, timeline, timeline-item]
no_blade: No Blade version was written: the Blade patterns cover full-page requests only.
group: Data management
---

## Dependencies

- Prop: `load(cursor, signal)` answering `{ entries, next }`; `next` is null on the last page. Entries come newest first.
- An entry is `{ id, at, who, action, changes: [{ field, before, after }] }`.

## Behaviour

- Days are the reader's local days. A page that continues a day joins its group.
- Load more sends one request. Its failure keeps what is shown and offers Retry.
- Empty and first-load failure are states of their own.

## Accessibility

- Each day is a heading above a list. Before and after are written as words, not shown by colour or strikethrough.
- After more entries came the focus is on the first of them, because the button may be gone.

## Common mistakes

- Grouping by the date part of the UTC string.
- Page numbers for a log that grows at the top: entries repeat. Use a cursor.
- An old value and a new one side by side with only an arrow: a screen reader reads two values with no meaning.
