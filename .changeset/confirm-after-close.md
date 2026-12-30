---
'@ispa-tech/element-vue': minor
'@ispa-tech/element-contracts': minor
---

`confirm()` and `Modal.confirm|info|success|warning|error` take `afterClose`: it runs once after the dialog has closed and the page can take the focus, so a page can move the focus when the button that opened the dialog is gone.
