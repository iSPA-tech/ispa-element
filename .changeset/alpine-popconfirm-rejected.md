---
"@ispa-tech/element-alpine": patch
---

Blade (Alpine) popconfirm on a submit button: the form is not sent when a promise given to `event.detail.wait()` rejects, or when the panel was closed while it waited. It was sent in both cases.
