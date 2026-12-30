---
title: Select with options from the server
summary: Search as the person types and keep the chosen label.
en: [remote select, async select, autocomplete from api, search select, select users from server, server search, server-side search, wrong option chosen, stale search results, block old results, options-for, optionsFor]
vi: [chọn từ máy chủ, tìm và chọn người dùng, chọn có tìm kiếm từ xa, tìm kiếm server, tìm kiếm phía máy chủ, chọn nhầm, kết quả tìm kiếm cũ, dữ liệu cũ]
vue: [select]
react: [form-item, input, select]
no_blade: No Blade version was written: the Blade patterns cover full-page requests only.
---

## Dependencies

- Prop: `search(term, signal)` answering `[{ value, label }]`.
- Vue: `ISelect` with `show-search` and `:filter-option="false"`. React 2026.12.24 and older: `ISelect` has no search event, so an `IInput` searches and the select shows the answer, as in the source.
- After 2026.12.24, `ISelect` of Vue and React and `IAutoComplete` of Vue take `optionsFor` (`options-for`), and React's `ISelect` has `onSearch` and `filterOption`. Blade, HTML, Svelte and Astro have no server search of this kind.

## Behaviour

- Waits 250 ms after typing; an older answer is dropped.
- The chosen option stays listed with its label after another search.
- A failure is written under the field.
- After 2026.12.24: pass `optionsFor`, the text that the options answer, so that Enter cannot choose a result of an older search. Keep both in one value that only the newest request sets (`answer = { query, rows }`), and pass `:options="answer.rows"` with `:options-for="answer.query"`, or `options={answer.rows} optionsFor={answer.query}`. On a failure set `{ query, rows: [] }`.

## Accessibility

- Fields have labels; the choice is announced; the keyboard chooses with arrows and Enter.

## Common mistakes

- Leaving the local filter on: it hides what the server found by another field.
- Server search without `optionsFor`: a late answer, a failed request, or `:options="rows.map(…)"` can offer old rows for new text.
- React 2026.12.24 and older: writing `onSearch` on `ISelect`; it does not exist there.
- Showing the raw value when the chosen option is not in the latest answer.
