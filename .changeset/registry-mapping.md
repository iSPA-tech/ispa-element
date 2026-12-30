---
'@ispa-tech/element-contracts': patch
---

Component registry: the mapping between the adapters now covers 30 components instead of 14. New are alert, breadcrumb, dropdown, input number, menu, menu item, radio, radio group, tabs, tag, textarea, time picker, time range picker, tooltip, tree and upload; the table says which adapters can choose one row at a time and lock a row. `autoSwap` of the time range picker is `partial`: left out, only Vue refuses an end before the start; the other packages swap the two.
