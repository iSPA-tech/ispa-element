---
'@ispa-tech/element-vue': minor
'@ispa-tech/element-contracts': patch
'@ispa-tech/element-codemod': patch
---

`i-switch` emits `toggle` (value, event) when a person toggles it. The codemod maps an ant-design-vue `@change` listener to `@toggle`, not to `@update:modelValue`: the normalisation on mount also emits `update:modelValue`, so a save handler there ran when the page opened.
