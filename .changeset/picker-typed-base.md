---
"@ispa-tech/element-vue": patch
"@ispa-tech/element-contracts": patch
---

A date or time that is typed keeps the part of the value that the format does not show. With `format="D MMM"` or `DD/MM`, `6 May` typed over a date in 2024 stays in 2024, and `ITimePicker` keeps the day of a `Date` value. Before, the year or the day of today took its place. Without a value it is still today's. In Vue the text of an end of a range, typed again after a slip, also keeps the time that the field does not show.
