---
"@ispa-tech/element-vue": patch
"@ispa-tech/element-contracts": patch
---

**A form with text that a picker cannot accept is no longer sent.** `IDatePicker`, `IRangePicker`, `ITimePicker` and `ITimeRangePicker` showed an error for `31/02/2027`, but the model kept the old date and the form sent it as if it were what the person typed. Now:

- `IForm` refuses the submit and `validate()`: `finishFailed` names the item with the reason, and the field gets the focus. This also happens without any rule on the item. In a form that the browser sends, the input carries the reason as its custom validity.
- The model still keeps the last accepted value. The refusal ends when the text is corrected, emptied, dropped with Escape or a reset, or replaced by a choice in the panel or by the page.
- A range with only one end typed or with one end emptied, and a typed time range with the end before the start, are refused in the same way. An empty end that the page disabled is not missing: the pair is committed with `null` for it.
- `validate()` also asks a picker in an item without a name; its entry in `errorFields` then has the name `[]`.
- A submit while the panel of a range is open sends the pair that the fields show, and a date that is still being typed when a script submits a form of the browser is sent, not the one before.
- The new event `textError` gives the reason, and an empty string when it ends, for a page that saves without a form.

Other visible changes: **a press outside no longer drops typed text**, it reads it as leaving the field does (a choice in the panel without **OK** is still dropped); **OK** takes text that was typed after the last choice; Escape in the closed field brings the value back; a typed end does not commit with the old value of a refused end; after a reset by the browser the field shows its value. Text that is being typed stays when the page renders the same value again, and goes when the page disables the picker. A typed week, which cannot be read, says to choose it in the calendar and no longer names a format. The message no longer moves a button away from under the press that made it appear.

A page with its own translations adds three texts: `ispa.datepicker.choose` ("Choose it in the calendar"), `ispa.rangepicker.incomplete` ("Enter both dates") and `ispa.timepicker.incomplete` ("Enter both times").
