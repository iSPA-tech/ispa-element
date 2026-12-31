---
'@ispa-tech/element-vue': patch
---

`IAutoComplete`, `ICascader`, `IDatePicker`, `IDropdown`, `IPopconfirm`, `IPopover`, `IRangePicker`, `ISelect`, `ITimePicker`, `ITimeRangePicker` and `ITooltip` can be drawn on a server, as with Nuxt. They stopped with `document is not defined`. The page then takes over the markup without a mismatch.
