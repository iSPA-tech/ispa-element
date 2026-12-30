---
'@ispa-tech/element-contracts': patch
---

Blade: `form-key` on `<x-ispa::form>` keeps forms with the same field names apart: after a refused request only the form that was sent shows its errors and its old input. `error-bag` names the error bag to read. `@ispaCell('key') ... @endIspaCell` in `<x-ispa::table>` draws the cells of a column with any Blade, with `$record`, `$value` and `$index`. Outside the tag of the table it is an error. A column without a `title` no longer throws. The contract of the number field says what `min` and `max` do to a typed value in each adapter.
