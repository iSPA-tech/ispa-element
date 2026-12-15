---
'@ispa-tech/element-contracts': minor
'@ispa-tech/element-vue': minor
'@ispa-tech/element-alpine': minor
---

`confirm` (Vue) and `$ispaConfirm` (Alpine) take a `confirmText` option: the dialog asks the person to type that text in a field before OK works. The focus starts in the field, OK stays disabled until the trimmed input equals the trimmed text, and Enter in the field confirms only when it matches. The label is the new string `ispa.confirm.type-to-confirm` ("Type {text} to confirm"), which `<x-ispa::strings />` now writes for the page language. Without the option the dialog is exactly as before.
