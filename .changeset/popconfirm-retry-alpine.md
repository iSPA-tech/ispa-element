---
"@ispa-tech/element-alpine": patch
---

`ispaPopconfirm`, and so `<x-ispa::popconfirm>` of the Blade package: when a promise given to `$event.detail.wait()` rejects, the panel stays open and the focus goes back to the answer the panel started on (OK, or Cancel for a destructive question), so the person can try again, as the contract says. It used to close. The form is still sent only when the promise fulfils.
