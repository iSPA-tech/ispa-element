---
"@ispa-tech/element-vue": patch
"@ispa-tech/element-contracts": patch
---

A form that is refused goes to its first field in error also when that field is in a closed panel or in a tab that is not shown: the panel or the tab opens and the field takes the focus. When another field in error can be seen, that one takes the focus as before and nothing opens.
