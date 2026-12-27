---
"@ispa-tech/element-alpine": patch
---

`ispaPopconfirm`, and so `<x-ispa::popconfirm>` of the Blade package: when a promise given to `$event.detail.wait()` rejects, the panel stays open and OK takes the focus, so the person can try again, as the contract says. It used to close. The form is still sent only when the promise fulfils.
