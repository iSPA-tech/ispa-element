---
"@ispa-tech/element-core": patch
"@ispa-tech/element-vue": patch
"@ispa-tech/element-alpine": patch
"@ispa-tech/element-contracts": patch
---

**Vue: a click on Cancel is no longer lost when the focus was in a field that is not valid.** Leaving the field showed its message, the message moved the button down, and the release missed it. This happened where the space between the items is smaller than the message: with `space-y-*` on the page, two messages at once, an error summary, or the inline layout. The rules still run at the blur; the message, the state and the summary are drawn when the press is over. The suggestion line of an email `input` (Vue and Blade) waits in the same way.
