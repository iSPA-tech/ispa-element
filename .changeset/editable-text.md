---
'@ispa-tech/element-contracts': minor
'@ispa-tech/element-core': minor
'@ispa-tech/element-vue': minor
'@ispa-tech/element-alpine': minor
---

New `i-editable-text` (and `<x-ispa::editable-text>`, `ispaEditableText` in `ispa-tech/element-blade`): text that turns into a field when the visitor presses its pencil. Enter saves, Escape cancels and returns the focus to the pencil, and leaving the field saves only a changed text. An empty text is refused with a message, an unchanged one closes without a save. A save that takes time reports back with `done()`; `done('message')` keeps the field open with the typed text and shows the error, and never puts the old text back. Core gains `editOutcome`.
