---
"@ispa-tech/element-react": patch
---

`IPopconfirm`: when the promise of `onConfirm` rejects, the panel stays open, OK stops being busy and the focus goes back to the answer the panel started on (OK, or Cancel for a destructive question), so the person can try again, as the contract says and as the Vue component does. It used to close. The same holds when `onConfirm` throws without returning a promise. An answer that comes after the panel was closed no longer closes a panel that was opened again.
