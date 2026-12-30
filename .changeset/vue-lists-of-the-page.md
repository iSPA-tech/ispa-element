---
"@ispa-tech/element-vue": patch
---

SortableList and Upload: a row or a file that the page adds or takes away in place (`push`, `splice`) is shown. Before, it was not, and the next move or removal wrote the list back without it. A list that the page sets while an item of a SortableList is held is no longer lost with the drop. Rows that have no key yet are each kept once.
