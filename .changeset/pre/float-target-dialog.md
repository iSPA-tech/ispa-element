---
'@ispa-tech/element-vue': patch
---

Select, auto-complete, tooltip and popconfirm panels open inside an open dialog instead of the page body, so an `i-modal` or `i-drawer` (which sit in the browser's top layer) no longer hides them.
