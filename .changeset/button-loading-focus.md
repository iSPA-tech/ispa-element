---
'@ispa-tech/element-vue': patch
'@ispa-tech/element-alpine': patch
'@ispa-tech/element-contracts': patch
---

Button: a loading button keeps the keyboard focus. It has `aria-disabled` and `aria-busy` and no longer the native `disabled` attribute; it still ignores presses, follows no link and submits no form. A test that looks for `disabled` on a loading button should look for `aria-disabled` or `aria-busy`. In Blade the Alpine plugin stops the presses, so update both together.
