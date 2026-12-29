---
"@ispa-tech/element-vue": patch
---

`IForm`: every submit is answered once, by the newest check of every field. A `validate()` or a second submit that overlaps it no longer causes a `finishFailed` with `outOfDate: true` in place of `finish`; a page that saves both in its submit handler and in `finish` now saves twice.

`finish` and `finishFailed` carry values that all rules judged together. When a value differed at any time during the checks (typed, written by the page or an async `submit` handler, written by a rule, or corrected by the rule of its own field), also when it is back, or when a field appeared or became required, the submit checks every field that the form has now again before it answers. This also holds for a `Map`, a `Set` and, in a reactive model, an instance of a class that is changed in place. Rules, also those that ask a server, can therefore run more than once in a submit. From the third extra round on the form first waits until the values rest, for 300 ms or for as long as the rules took, so typing on does not repeat the rules for each key. A submit repeats its rules in 10 more rounds at most, not counting those that typing or a progress in a field causes, and waits 60 seconds in all for the values to rest, plus the time of the rules. A rule that changes a field for the time of its check in every round reaches that limit. A field that is removed during a submit is not in `finish`.

At such a limit `finishFailed` comes with `outOfDate: true`, and with `errorFields: []` when no rule has refused anything. The form shows no message then, so the page must: end the loading state and ask the person to save again. The same event comes when a value cannot be read or compared because something in it throws; the console names the error.

During a submit each `validator`, also one inside `fields` or `defaultField`, gets its own copy of a list, a plain object or a date. `finish` hands over the value of the model, which all rules judged: what a validator changes in its copy is lost, also for the next rule. Write a corrected value to the model.

`resetFields()`, also of one field, removing the form and a newer submit end a submit that still waits: it emits nothing and no field stays in the validating state. A page that clears its loading state only in `finish` and `finishFailed` must clear it itself when it resets. `resetFields()` and removing the form also reject a `validate()` that still waits for these fields, with `outOfDate: true`; before, it resolved with the reset values or, after an unmount, with none. Show no "check the form" message for a rejection with `outOfDate: true`.

Rules that validate each other without end, also after an `await`, are stopped: the submit emits `finishFailed` and `validate()` rejects, both with `outOfDate: true`, and a development build names the fields. Many fields that validate one shared field, or one rule that validates a field for each row of a list, are not such a cycle. A blur or a change during a submit or a `validate()` runs every rule of the field, so it no longer hides an error.

`validate()` rejects with the error when a value cannot be copied. The form no longer writes into an instance of a class that is the value of one field and holds that of another.
