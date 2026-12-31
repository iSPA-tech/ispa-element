---
title: Select with options from the server
summary: Searches as you type, keeps the label.
en: [remote select, async select, autocomplete from api, search select, select users from server, server search, server-side search, wrong option chosen, server search must not choose the wrong option, stale search results, block old results, options-for, optionsFor]
vi: [chọn từ máy chủ, tìm và chọn người dùng, chọn có tìm kiếm từ xa, tìm kiếm server, tìm kiếm phía máy chủ, chọn nhầm, kết quả tìm kiếm cũ, dữ liệu cũ]
vue: [select]
react: [form-item, select]
no_blade: No Blade file is needed: the select of Blade has the prop `remote` in the releases after 2026.12.27.
group: Forms
---

## Dependencies

- Prop: `search(term, signal)` answering `[{ value, label }]`.
- Vue and React from 2026.12.25: `ISelect` with `show-search`, `:filter-option="false"`, `@search` and `options-for` (`showSearch`, `filterOption={false}`, `onSearch`, `optionsFor`). `IAutoComplete` of Vue takes `options-for` too. HTML, Svelte and Astro have no server search of this kind.
- Blade, in the releases after 2026.12.27: `<x-ispa::select name="student" remote="/students/search" />` asks `?q=` and takes `[{ value, label }]`; `remote-map` names other keys. The select drops old answers and shows a failure itself. It works for one value and for several, not for tags or groups.
- React 2026.12.24 and older: `ISelect` has no `onSearch`; search in an `IInput` and show the answer in the select.

## Behaviour

- Waits 250 ms after typing; an older answer is dropped.
- The chosen option stays listed with its label after another search, below the new rows, so that Enter takes a new row.
- A failure is written under the field.
- `optionsFor` is the text that the options answer: Enter cannot choose a result of an older search. Keep both in one value that only the newest request sets (`answer = { query, rows }`), and on a failure set `{ query, rows: [] }`.

## Accessibility

- Fields have labels; the choice is announced; the keyboard chooses with arrows and Enter.

## Common mistakes

- Leaving the local filter on: it hides what the server found by another field.
- Server search without `optionsFor`: a late answer, a failed request, or `:options="rows.map(…)"` can offer old rows for new text.
- Showing the raw value when the chosen option is not in the latest answer.
