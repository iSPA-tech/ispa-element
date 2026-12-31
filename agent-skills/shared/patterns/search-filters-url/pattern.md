---
title: Search and filters kept in the address
summary: Filters live in the URL: reload, sharing and Back keep the list.
en: [search and filters, filter list, url state, query string filters, back button keeps filters]
vi: [tìm kiếm và lọc, bộ lọc danh sách, lưu bộ lọc trên địa chỉ, quay lại giữ bộ lọc]
vue: [alert, button, empty, input, select, spin]
react: [alert, button, empty, input, select, spin]
blade: [button, empty, input]
group: Data management
---

## Dependencies

- Prop: `search(query, signal)`.
- Blade: `action`, `rows`, `q` and `status`; the controller reads and checks the parameters.
- No router: it uses `history.pushState`. In a router app, replace `read` and `write` with the router, or two sources of truth appear.

## Behaviour

- Blade is a GET form and needs no script: a page load for each search.
- Typing does not search; Enter or Search applies, Clear empties.
- Unknown values in the address are ignored; other parameters stay.
- The newest request wins, even when the backend ignores the abort signal.

## Accessibility

- The form is a `search` landmark, every field has a label, and the result count is announced.

## Common mistakes

- Reading the URL only on first load: Back then changes the address and not the list.
- Writing a history entry for every key press.
