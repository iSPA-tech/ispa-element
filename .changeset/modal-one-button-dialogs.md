---
'@ispa-tech/element-vue': minor
'@ispa-tech/element-contracts': patch
'@ispa-tech/element-codemod': patch
---

`Modal.info`, `Modal.success`, `Modal.warning` and `Modal.error` raise the confirm dialog with one button, for a message to acknowledge, with the ant-design-vue signatures (`confirm` takes `okCancel: false` and `type`). The codemod moves a `Modal` import that uses them.
