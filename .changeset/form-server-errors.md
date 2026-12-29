---
"@ispa-tech/element-vue": patch
"@ispa-tech/element-contracts": patch
---

`IForm` has two new methods. `setFieldErrors(errors, values?)` puts errors that no rule found, such as those of a 422 answer, at their fields, also nested ones and rows of a list. It returns the errors that belong to no field, and those that came too late because the field was edited or the form was sent again. `getFieldErrors()` tells which fields show an error, and whether a rule or `setFieldErrors` gave it.
