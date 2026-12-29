---
"@ispa-tech/element-contracts": patch
---

The contract of the form says what happens when a submit overlaps a `validate()`, a newer submit, a reset or the removal of the form, which values `finish` and `finishFailed` carry, when a submit checks every field again, that `validate()` resolves with the values of the model at that moment, what a validator receives, how often a submit repeats its rules, that the page must show a message for a `finishFailed` with `outOfDate: true`, what the form cannot see, which cycles of validations the form stops, and that the request after `finish` belongs to the page. The registry leaves out a Vue prop that its source marks as `@internal`.
