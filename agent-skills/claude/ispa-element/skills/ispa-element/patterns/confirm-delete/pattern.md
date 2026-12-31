---
title: Confirm before deleting
summary: A question beside the button; a failed delete stays open and says so.
en: [confirm delete, delete confirmation, are you sure before delete, destructive action]
vi: [xác nhận xóa, hỏi lại trước khi xóa, xóa có xác nhận]
vue: [alert, button, empty, popconfirm]
react: [alert, button, empty, popconfirm]
blade: [button, form, popconfirm]
group: User interaction
---

## Dependencies

- Props: `list()`, `remove(id)`; `remove` rejects when it fails.
- Blade: a `DELETE` form; the server authorises and redirects with a message.

## Behaviour

- Cancel has the focus first. The promise of the confirm handler keeps OK busy, so one request is sent.
- Vue and React: a rejected promise keeps the question open. Blade: the page reloads, so show the failure from the session.
- Blade without JavaScript sends the form at once.

## Accessibility

- Each button names its record. Escape returns the focus to the button; after a delete it goes to the next row or the heading.

## Common mistakes

- Catching the error inside the handler and resolving: the question closes as if it had worked.
- Removing the row before the server answered.
- React has a `confirm()` function only from 2026.12.24: with an older one use `IPopconfirm` or `IModal`.
