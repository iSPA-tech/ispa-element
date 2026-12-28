---
"@ispa-tech/element-vue": patch
---

`IForm`: every submit is answered once, by the newest check of every field. A `validate()` or a second submit that overlaps it no longer causes a `finishFailed` with `outOfDate: true` in place of `finish`; a page that saves both in its submit handler and in `finish` now saves twice.

`finish` and `finishFailed` carry values that all rules judged together. When a value changed during the checks (typed, written by the page or an async `submit` handler, written by a rule, or corrected by the rule of its own field, also after an `await`), the submit checks every field again before it answers. Rules, also those that ask a server, can therefore run more than once in a submit, and the event comes when a round finds nothing new. After 100 rounds, which only a rule that writes a new value each time causes, `finishFailed` comes with `outOfDate: true`. During a submit a `validator` gets a copy of a list, a plain object or a date.

`resetFields()`, also of one field, removing the form and a newer submit end a submit that still waits: it emits nothing and no field stays in the validating state. A page that clears its loading state only in `finish` and `finishFailed` must clear it itself when it resets. `resetFields()` and removing the form also reject a `validate()` that still waits for these fields, with `outOfDate: true`; before, it resolved with the reset values or, after an unmount, with none. Show no "check the form" message for a rejection with `outOfDate: true`.

Rules that validate each other without end, also after an `await`, are stopped: the submit emits `finishFailed` and `validate()` rejects, both with `outOfDate: true`, and a development build names the fields. Many fields that validate one shared field are not such a cycle. A blur or a change during a submit or a `validate()` runs every rule of the field, so it no longer hides an error.
