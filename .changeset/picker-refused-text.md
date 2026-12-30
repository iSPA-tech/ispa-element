---
"@ispa-tech/element-vue": patch
"@ispa-tech/element-contracts": patch
---

**A form with text that a picker cannot accept is no longer sent.** `IDatePicker`, `IRangePicker`, `ITimePicker` and `ITimeRangePicker` showed an error for `31/02/2027`, but the model kept the old date and the form sent it as if it were what the person typed. Now:

- `IForm` refuses the submit and `validate()`: `finishFailed` names the item with the reason, and the field gets the focus. This also happens without any rule on the item. In a form that the browser sends, the input carries the reason as its custom validity.
- The model still keeps the last accepted value. The refusal ends when the text is corrected, emptied, dropped with Escape or a reset, or replaced by a choice in the panel or by the page.
- A range with only one end typed, and a typed time range with the end before the start, are refused in the same way.
- The new event `textError` gives the reason, and an empty string when it ends, for a page that saves without a form.

Other visible changes: **a press outside no longer drops typed text**, it reads it as leaving the field does (a choice in the panel without **OK** is still dropped); **OK** takes text that was typed after the last choice; Escape in the closed field brings the value back; a typed end does not commit with the old value of a refused end; after a reset by the browser the field shows its value. The message no longer moves a button away from under the press that made it appear.
