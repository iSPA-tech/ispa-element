---
"@ispa-tech/element-core": patch
---

New helpers `awaitsOtherEnd` (a typed end of a range is out of order with the old value of the other end, so the pair waits instead of being swapped) and `secondOfDay` (to put two times in order). The date range and time range pickers of Vue, React and Alpine share them.
