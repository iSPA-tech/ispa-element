---
"@ispa-tech/element-vue": patch
"@ispa-tech/element-core": minor
"@ispa-tech/element-contracts": patch
---

**A choice in the open panel of a picker that needs OK is sent when the person presses Save.** A press on Save, or on a link or another field, closed the panel and dropped the choice, so the form sent the old value while the fields had just shown a new one. This was so for `IRangePicker` with `show-time`, `ITimeRangePicker`, `IDatePicker` with `show-time` and `ITimePicker`.

- A press outside on something that acts or takes text (a button, a link, a field, a label) now commits a complete and valid choice, before the press does its work. Enter in the field, and a submit from a script, do so too.
- Half a pair stays in the fields, marked invalid with "Enter both dates" or "Enter both times", and the form is not sent. A missing end that is opened again shows the month of the other one.
- Escape, and a press on the empty page, still drop the choice.

A page that relied on a press on its own button to cancel the choice: press Escape, or write the old value back. `element-core` exports the rule that all web packages now share, `createPickerDraft` and `holdSubmit`, for adapters.
