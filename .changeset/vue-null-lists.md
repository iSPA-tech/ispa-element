---
"@ispa-tech/element-vue": patch
---

CheckboxGroup and SortableList: a `modelValue` of `null`, as an API gives for an empty list, is an empty list instead of an error.
