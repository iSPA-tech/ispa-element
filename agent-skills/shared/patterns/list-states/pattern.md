---
title: Loading, empty, error and ready
summary: The states of a list, with old rows kept when a reload fails.
en: [loading state, empty state, error state, retry, skeleton list]
vi: [trạng thái đang tải, danh sách trống, báo lỗi và thử lại, đang tải trống lỗi]
vue: [alert, button, empty, skeleton]
react: [alert, button, empty, skeleton]
no_blade: No Blade version was written: the Blade patterns cover full-page requests only.
group: User interaction
---

## Dependencies

- Prop: `load(signal)`.

## Behaviour

- `null` rows mean not loaded; an empty list means nothing exists. The two never look alike.
- A failed reload keeps the rows and says they may be old.

## Accessibility

- The first load is a named status, the region is `aria-busy` while loading, and Retry is a button.

## Common mistakes

- Showing the empty state while the first request runs.
- Clearing the rows on reload or failure.
