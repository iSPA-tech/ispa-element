---
"@ispa-tech/element-alpine": patch
---

The time range picker (`ispaTimePicker` with `range`, used by the Blade component): a new range typed over an old one keeps both times, with Enter and with Tab. A start after the old end (or an end before the old start) swapped at once, so the old time took the place of the typed one. The first time now waits in its field for the second one; Escape in the open panel drops it, also a pair refused with `autoSwap: false`, and leaving the control commits the pair in order.
