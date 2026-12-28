---
'@ispa-tech/element-react': patch
---

`IDatePicker`, `ITimePicker`, `IRangePicker` and `ITimeRangePicker` take a `ref`: it gives the first field, so a form can move the focus to it.

The four are now `forwardRef` components, so `typeof IDatePicker` is `'object'` and no longer `'function'`. Code that calls one of them as a function, or checks for a function, has to render it as an element instead.
