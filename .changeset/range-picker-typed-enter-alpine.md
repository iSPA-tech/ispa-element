---
"@ispa-tech/element-alpine": patch
---

The range picker (`ispaDatePicker` with `range`, used by the Blade component): a new range typed over an old one keeps both dates, with Enter and with Tab. A start after the old end (or an end before the old start) swapped at once, so the old date took the place of the typed one. The first date now waits in its field for the second one; Escape in the open panel drops it, and leaving the control commits the pair in order.
