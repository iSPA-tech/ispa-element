---
"@ispa-tech/element-vue": patch
---

ColorInput and InputNumber: a form that is submitted while the field still holds typed text reads that text first. ColorInput refuses text that is not a colour, with its message under the box, where the form sent the old colour before; InputNumber keeps to its limits and shows the number that is sent. A `validate()` that is no submit leaves the text of the field that has the focus as it is typed.
