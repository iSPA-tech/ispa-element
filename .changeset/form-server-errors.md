---
"@ispa-tech/element-vue": patch
"@ispa-tech/element-contracts": patch
---

`IForm` has two new methods. `setFieldErrors(errors, values?)` puts errors that no rule found, such as those of a Laravel 422 answer, at their fields, also nested ones and rows of a list. Pass the object that `finish` gave as `values`: errors that came too late, because the field was edited, its row or record is another one, or the form was submitted again or reset, are then returned in `stale` and not shown. The form knows another record in the same model by its `id`; a page without one calls `resetFields()` before it writes the next record. Errors that belong to no field are returned in `unknown`. An error goes when its value changes or its row leaves, and never holds up the next submit. The object that `validate()` gives is not accepted as `values`. `getFieldErrors()` tells which fields show an error, and whether a rule or `setFieldErrors` gave it. The types `FieldErrors`, `FieldErrorsResult` and `ShownFieldError` are exported.
