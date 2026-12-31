---
title: Recent activity with an overview chart
summary: A date filter, entries per day as bars or a table, and the newest entries.
en: [activity feed, recent activity, recent records, overview chart, activity per day, bar chart with table, dashboard date filter]
vi: [hoạt động gần đây, nhật ký hoạt động, biểu đồ tổng quan, biểu đồ theo ngày, bản ghi mới nhất, lọc theo ngày]
vue: [alert, button, empty, picker, spin]
react: [alert, button, empty, picker, spin]
no_blade: No Blade version was written: the Blade patterns cover full-page requests only.
group: Dashboard
---

## Dependencies

- Prop: `load({ from, to }, signal)` returning `{ id, at, who, action }`, with `at` as an ISO moment and the days as `YYYY-MM-DD` or `null`.
- No chart library: the bars are elements with a width.
- The server filters by day in a time zone; say which one, and use the same one for the labels.

## Behaviour

- The newest request wins. A failed load says so, keeps what was there and offers Retry.
- The chart has one bar for each day from the first to the last entry, quiet days included, for the newest 14 of them.
- "Show as table" swaps the bars for a table of the same numbers.

## Accessibility

- Every bar has its day and its number as text; the bar itself is decoration and is hidden from screen readers. Nothing is told by colour.
- The table has a row header for each day. The count of entries is announced after a filter.

## Common mistakes

- A chart drawn on a canvas with no text beside it.
- Leaving out days without entries, so that two weeks look like two days.
- Filtering by UTC days while showing local ones.

## Known limits

- The counts are of the entries that `load` returned. If the list is cut or paged, ask the server for the counts.
- One series. For more, or for axes and tooltips, use a chart library.
