---
title: Loading, empty, error and ready
summary: The states of a list, with old rows kept when a reload fails.
en: [loading state, empty state, error state, retry, skeleton list]
vi: [trạng thái đang tải, danh sách trống, báo lỗi và thử lại, đang tải trống lỗi]
vue: [alert, button, empty, skeleton]
react: [alert, button, empty, skeleton]
blade: [alert, button, empty]
group: User interaction
---

## Dependencies

- Prop: `load(signal)`. Blade: `rows` and `failed`, which the controller sets.

## Behaviour

- Blade has no loading state: the page comes when the rows are there. Retry loads the same address again.
- `null` rows mean not loaded; an empty list means nothing exists. The two never look alike.
- A failed reload keeps the rows and says they may be old.

## Accessibility

- The first load is a named status, the region is `aria-busy` while loading, and Retry is a button.

## Common mistakes

- Showing the empty state while the first request runs.
- Clearing the rows on reload or failure.
