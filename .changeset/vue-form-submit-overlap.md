---
"@ispa-tech/element-vue": patch
---

`IForm`: every submit is answered once, by the newest check of every field. A `validate()` or a second submit that overlaps it no longer causes a `finishFailed` with `outOfDate: true` in place of `finish`. `finish` and `finishFailed` carry the values that were checked, also when the model changed meanwhile; when a value changed, a `validate()` of some fields during a submit checks every field of the submit again, so `finish` only has values that all rules judged together. `resetFields()`, removing the form and a newer submit end a submit that still waits: it emits nothing and no field stays in the validating state. During a submit a `validator` gets a copy of a list, a plain object or a date. A blur or a change during a submit or a `validate()` runs every rule of the field, so it no longer hides an error. New: `submitTimeout` (milliseconds, no limit by default) limits how long a submit waits; then `finishFailed` comes with `reason: 'timeout'`.
