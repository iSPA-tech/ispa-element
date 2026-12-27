---
"@ispa-tech/element-alpine": patch
---

Blade (Alpine) modal: OK can wait for a promise. A listener of `ispa-ok` calls `event.detail.wait(promise)`: OK is busy and cannot be pressed twice, and Cancel, the button in the corner, Escape and the dark area are ignored until the promise settles. When it fulfils the dialog closes, or the form of `ok-form` is sent; when it rejects the dialog stays open and OK can be pressed again. Without `wait` nothing changes.

This changes behaviour: a modal rendered with `confirm-loading` can no longer be closed with Cancel, the button in the corner, Escape or the dark area while OK is busy, as in Vue.
