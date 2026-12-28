---
'@ispa-tech/element-html': patch
---

The date and time picker of plain HTML no longer looks up an element with an empty id when its field has no `list`. Firefox wrote a warning to the console each time such a picker opened.
