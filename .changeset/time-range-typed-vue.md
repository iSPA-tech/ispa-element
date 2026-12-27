---
"@ispa-tech/element-vue": patch
---

`ITimeRangePicker` with `auto-swap`: a new range typed over an old one with Enter after each time keeps both times. A start after the old end (or an end before the old start) swapped at once, so the old time took the place of the typed one. The first time now waits in its field for the second one, as it did with Tab, and "Swapped" is not shown while it waits. Leaving the control still commits the pair in order. Without `auto-swap` nothing changes.
