---
'@ispa-tech/element-vue': patch
'@ispa-tech/element-react': patch
---

Every control in a form item is described by the message of the item, and an `aria-describedby` of the page is kept before it.

- Vue: the cascader, the color input, the one-time code and the segmented control, and the second field of the range picker and the time range picker. On the color input and the one-time code, an `aria-describedby` of the page is now on the text field, no longer on the root.
- React: `IDatePicker`, `ITimePicker`, `IRangePicker`, `ITimeRangePicker`, `IInputNumber`, `ISlider`, `IRate`, `ISwitch`, `IChipGroup` and `ISegmented` did not read the form item. They now take its id, label, message, error state and required state like `IInput` does. A group with an `aria-label` of its own keeps that name.
- Blade: on the cascader, the native select, the auto-complete, the radio group and the checkbox group, an `aria-describedby` of the page no longer replaces the error of the field. The color input and the one-time code put it on the text field, and the one-time code points at the error of its `name`.
