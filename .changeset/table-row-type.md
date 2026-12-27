---
'@ispa-tech/element-vue': patch
---

`i-table` takes records of any object type in `dataSource`. Rows typed with an `interface` were refused by the type check (`Order[]` is not assignable to `Row[]`).
