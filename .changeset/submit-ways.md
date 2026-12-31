---
"@ispa-tech/element-contracts": patch
---

The contract of the form has a table of the ways to submit (a click, Enter, `requestSubmit()`, `novalidate`, `formnovalidate`, `form.submit()`) with what each one skips. The contracts of the button, the upload, the number field and the date picker no longer treat `formnovalidate` and `form.submit()` as the same.
