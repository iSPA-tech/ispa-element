---
title: Select with options from the server
summary: Search as the person types and keep the chosen label.
en: [remote select, async select, autocomplete from api, search select, select users from server]
vi: [chọn từ máy chủ, tìm và chọn người dùng, chọn có tìm kiếm từ xa]
vue: [select]
react: [form-item, input, select]
no_blade: No Blade version was written: the Blade patterns cover full-page requests only.
---

## Dependencies

- Prop: `search(term, signal)` answering `[{ value, label }]`.
- Vue: `ISelect` with `show-search` and `:filter-option="false"`. React: `ISelect` has no search event, so an `IInput` searches and the select shows the answer.

## Behaviour

- Waits 250 ms after typing; an older answer is dropped.
- The chosen option stays listed with its label after another search.
- A failure is written under the field.

## Accessibility

- Fields have labels; the choice is announced; the keyboard chooses with arrows and Enter.

## Common mistakes

- Leaving the local filter on: it hides what the server found by another field.
- React: writing `onSearch` on `ISelect`; it does not exist.
- Showing the raw value when the chosen option is not in the latest answer.
