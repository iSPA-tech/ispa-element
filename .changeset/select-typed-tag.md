---
"@ispa-tech/element-vue": patch
"@ispa-tech/element-alpine": patch
"@ispa-tech/element-contracts": patch
---

A select with `mode="tags"` no longer loses a tag that was typed and not entered. The text becomes a tag when the person leaves the field, with Tab or with a press elsewhere, and in a submit that leaves the focus in the field. Blade gets this through `element-alpine`.

This changes what leaving the field does: before, the text was dropped without a word. Escape drops it, as before. A tag that is chosen already is not added twice, and the name of a disabled option is still dropped. In `mode="multiple"` the text is only a search and is dropped as before.
