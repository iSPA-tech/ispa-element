---
"@ispa-tech/element-vue": patch
---

`IPopconfirm`: an answer of `@confirm` that comes after the panel was closed no longer reaches the panel that was opened again. A late fulfilment closed it, and a late rejection ended its wait and moved the focus.
