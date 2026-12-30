---
"@ispa-tech/element-vue": patch
---

ColorInput and InputNumber: a form that is submitted while the field still holds typed text reads that text first. ColorInput refuses text that is not a colour, with its message under the box, where the form sent the old colour before; InputNumber keeps to its limits and shows the number that is sent. A `validate()` that is no submit leaves the number, the colour or the tag of a Select that is being typed as it is; the date and time pickers read their text there, as before. Refused text in a `<fieldset>` that the page disables no longer stops the submit. A form reset puts a field that the page does not bind back to the value that the page gave it.
