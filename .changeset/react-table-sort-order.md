---
'@ispa-tech/element-react': patch
'@ispa-tech/element-contracts': patch
---

Table: a column takes `sortOrder` (`ascend`, `descend` or `null`), so that the page keeps the order, and `defaultSortOrder` for the order at the start. With `sortOrder` a press on a header calls `onChange` with the next order and changes nothing by itself. A table without the two works as before.
