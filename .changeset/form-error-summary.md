---
'@ispa-tech/element-contracts': minor
'@ispa-tech/element-core': minor
'@ispa-tech/element-vue': minor
'@ispa-tech/element-alpine': minor
---

`i-form` and `<x-ispa::form>` take `errorSummary`. After a failed submit a box at the top lists each field in error as a link (label, then the first message) and the focus goes to its heading; in Blade the box is built from the `$errors` bag. A link focuses its field and first shows it: the field raises a bubbling `ispa:reveal` event that a closed `collapse` panel opens on and an inactive `tabs` tab is chosen on (Vue and Alpine). A control without an id gets `<form name>-<path>`. The box follows the fields as they are fixed. New core exports `requestReveal`, `panelIndexOf` and `REVEAL_EVENT`, a new Alpine data component `ispaFormSummary`, and the string `ispa.form.error-summary`.
