---
'@ispa-tech/element-contracts': minor
'@ispa-tech/element-vue': minor
'@ispa-tech/element-alpine': minor
---

`i-checkbox-group` and `<x-ispa::checkbox-group>` take `look="chip"`: each option is a pill, and a chosen pill fills with the primary colour and shows a tick. The native checkboxes stay in the page, hidden from the eye only, so labels, forms and the keyboard are unchanged. New `max` prop limits the choice: once that many are chosen the unchecked boxes are disabled and a polite live text says why. In Blade the new `ispaCheckboxGroup` script does the locking. New string `ispa.checkbox-group.max`.
