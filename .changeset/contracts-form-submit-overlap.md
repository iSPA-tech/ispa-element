---
"@ispa-tech/element-contracts": patch
---

The contract of the form says what happens when a submit overlaps a `validate()`, a newer submit, a reset or the removal of the form, which values `finish` and `finishFailed` carry, and what a validator receives. The registry leaves out a Vue prop that its source marks as `@internal`.
