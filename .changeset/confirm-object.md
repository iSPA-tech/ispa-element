---
"@ispa-tech/element-alpine": patch
"@ispa-tech/element-contracts": patch
---

`x-ispa-confirm` also takes an object with the options of `$ispaConfirm`: `x-ispa-confirm.danger="{ title: 'Delete this post?', content: 'It cannot be restored.', okText: 'Delete' }"`. A string works as before. A `confirmText` that is a number no longer stops the dialog from opening.
