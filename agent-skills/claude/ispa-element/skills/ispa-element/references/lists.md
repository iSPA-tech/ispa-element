# Lists: table, filters, pagination

Check `lookup show table` and `show pagination` first. Column and pagination features differ a lot between adapters: read the "NO <adapter> NAME" line before you design the screen. The column object is a type: `lookup type TableColumn` in Vue, `lookup type ITableColumn` in React, Svelte and Astro.

## Behavior a list screen needs

A working Vue example is the admin list in the library repository; the pattern holds for every framework. [1]

- Keep the applied query (filters and page) in one place; keep it in the URL when the person should be able to share or go back.
- A change of a filter returns to page 1.
- Drop the answer of an older request, so that a slow one cannot replace a newer one.
- Keep the last good rows when a request fails, and show the error with a retry.
- Tell "no records yet" from "nothing matches the filters".
- When a page no longer exists after a delete, go to the last page that does.

## On a phone

In the releases after 2026.12.27 the table of Vue, React and Blade takes `stack`: in a box narrower than 576 px each row stands as a card with the labels of its columns. A column with `fold` moves under the first one before that. Older versions: `lookup pattern responsive-table`. [7]

## Per adapter

- **React:** give the table a new array when the data changes. [2]
- **Blade:** cells are written with `@ispaCell` (from 2026.12.25) or with `cells` closures; see the header comment of the view (`lookup types table`). Filters are an ordinary `GET` form and pagination comes from the server. [3]
- **Astro:** `ITable` has no pages or loading state of its own, and `IPagination` has links only; use `paginate()` of Astro. [4]
- **Svelte:** cells come from one `cell` snippet. [5]
- **HTML:** sorting and row choice come from `<ispa-table>`; `preventDefault()` on `ispa:sort` for server sorting. [6]

## Sources

1. examples/vue-admin-list/README.md and examples/vue-admin-list/src/blocks/use-list-query.ts (https://github.com/iSPA-tech/ispa-element/tree/main/examples/vue-admin-list)
2. https://element.ispa.tech/getting-started/react
3. packages/blade/README.md
4. packages/astro/README.md
5. packages/svelte/README.md
6. packages/html/README.md
7. packages/contracts/components/table.md
