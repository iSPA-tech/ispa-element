---
"@ispa-tech/element-react": patch
"@ispa-tech/element-svelte": patch
---

React and Svelte modal: the person cannot close the dialog while OK is saving, as in Vue.

This changes behaviour: while a promise of `onOk` (React) or `onok` (Svelte) is pending, Cancel, the button in the corner, Escape and a press on the dark area are ignored, and the two buttons are disabled. `onCancel`, `onClose` and `oncancel` are not called. They work again when the promise settles, also when it rejects. In Svelte the same holds while `confirmLoading` is on. A page that sets `open` to false itself still closes the dialog. A promise that never settles keeps the dialog open, so give a request a time limit.

A promise of OK that rejects keeps the dialog open and is no longer reported by the browser as an unhandled rejection: the page reports its own error.
