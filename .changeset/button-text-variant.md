---
'@ispa-tech/element-vue': minor
'@ispa-tech/element-contracts': patch
'@ispa-tech/element-codemod': patch
---

`i-button` (Vue and Blade) gains the `text` variant: ant-design's text button, with the full text colour, no edge and a soft fill on hover. The `a-button` mapping keeps `type="text"` as `text`, and a `type` ant-design does not know becomes `default`, as ant-design renders it: a value table may carry `'*'` for every value it does not list.
