---
'@ispa-tech/element-alpine': patch
---

`$ispaConfirm({ danger: true })` and `x-ispa-confirm.danger` start with the focus on Cancel, as `confirm` in Vue and React and `popconfirm` do. Before, the focus was on OK, so Enter confirmed the destructive action. A test or script that presses Enter to confirm has to press OK.
