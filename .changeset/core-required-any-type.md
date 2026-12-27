---
'@ispa-tech/element-core': patch
'@ispa-tech/element-vue': patch
---

Form rules: a rule that only says `required` again accepts a number, a boolean, a list, a date or an object when the form item has a label. Since 2026.12.11 such a value failed with the rule's message (or "is not a string"), so a form with a required number field could not be sent unless the rule also had a `type`.
