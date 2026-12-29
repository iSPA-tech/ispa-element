---
'@ispa-tech/element-react': patch
---

`IDatePicker` and `ITimePicker`: Escape drops the text that was typed, as the Vue pickers and the contract do. Before, the field kept it and committed it when the focus left.
