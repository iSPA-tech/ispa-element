---
"@ispa-tech/element-react": patch
"@ispa-tech/element-contracts": patch
---

A date or time that is typed into `IDatePicker`, `IRangePicker`, `ITimePicker` or `ITimeRangePicker` keeps the part of the value that the format does not show: the year of `D MMM` or `DD/MM`, the day of a time. Before, today's took its place, so `6 May` typed over a date in 2024 became a date of this year. Without a value it is still today's.
