---
title: Dashboard figures that open a list
summary: Each figure loads and fails on its own and links to its list.
en: [dashboard statistics, kpi cards, stat tiles, summary numbers, counts that link to a filtered list, admin dashboard]
vi: [thống kê tổng quan, số liệu trang chủ quản trị, thẻ chỉ số, bảng điều khiển thống kê, số đếm dẫn đến danh sách]
vue: [button, stat-tile]
react: [button, stat-tile]
no_blade: No Blade version was written: the Blade patterns cover full-page requests only.
group: Dashboard
---

## Dependencies

- Prop: `figures`, a list of `{ key, label, href, load(signal) }`. Keep the list the same object between draws.
- `href` is the list with its filter in the address; `search-filters-url` reads it. In Vue, `to` uses the application's router when there is one.

## Behaviour

- Every figure has its own skeleton and its own failure; one that fails does not hide the others.
- A failed figure is not a link and is never shown as 0. Retry loads that one only.

## Accessibility

- A figure is one link whose name is its label and value. Retry names the figure; the focus moves to the link once it is back.

## Common mistakes

- `Promise.all` over the figures: one failure empties the dashboard.
- Showing 0 while loading or after a failure.
- A Retry button inside the link of the tile.
- A link whose list does not use the same filter as the count.
