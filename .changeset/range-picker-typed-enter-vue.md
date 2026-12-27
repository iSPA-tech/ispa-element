---
"@ispa-tech/element-vue": patch
---

`IRangePicker`: a new range typed over an old one with Enter after each date keeps both dates. A start after the old end (or an end before the old start) swapped at once, so the old date took the place of the typed one and was sent with the form. The first date now waits in its field for the second one, as it did with Tab. Leaving the control still commits the pair in order.
