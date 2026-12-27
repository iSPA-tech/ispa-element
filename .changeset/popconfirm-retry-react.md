---
"@ispa-tech/element-react": patch
---

`IPopconfirm`: when the promise of `onConfirm` rejects, the panel stays open, OK stops being busy and takes the focus, so the person can try again, as the contract says and as the Vue component does. It used to close. An answer that comes after the panel was closed no longer closes a panel that was opened again.
