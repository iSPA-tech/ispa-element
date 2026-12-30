---
'@ispa-tech/element-vue': patch
'@ispa-tech/element-contracts': patch
---

`validate()` of a form no longer resolves with the value before while the focused field holds text that stands for another one: a number out of its limits, a text that is no number, a colour that was not taken yet, or a tag that was not entered. It rejects with an entry for the field and leaves the text as it is typed. A submit reads such text first, as before.
