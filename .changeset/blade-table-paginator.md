---
"@ispa-tech/element-alpine": patch
"@ispa-tech/element-contracts": patch
---

Blade table: `data-source` takes a Laravel paginator. Its items are the rows; a `LengthAwarePaginator` also gives the total, the page size, the current page and the page name when `pagination` does not. A `Paginator` or `CursorPaginator` has no total, so no page numbers are drawn. Before, a paginator drew ten empty rows and no error.
