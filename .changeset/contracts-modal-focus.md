---
'@ispa-tech/element-contracts': patch
---

The contract of the modal says that the focus returns to the control that opened the dialog, not to whatever had the focus before, what happens when that control cannot take it, that the focus stays in the dialog on top, and that the dialogs under it are `inert`. The drawer and the confirm refer to it.
