---
"@ispa-tech/element-react": patch
---

`ITable` goes back to page 1 when the sorting changes, as in Vue. Where the page controls the page number, the table reports page 1 with `onChange` and `pagination.onChange`, and does not change it by itself.
