---
"@ispa-tech/element-react": patch
---

`ITimeRangePicker`: a new range typed over an old one keeps both times, with Enter and with Tab. A start after the old end (or an end before the old start) swapped at once, so the old time took the place of the typed one. The first time now waits in its field for the second one; leaving the control commits the pair in order, or refuses it with `autoSwap={false}`. In `ITimeRangePicker` and `IRangePicker`, Escape in the open panel now drops the typed text and a waiting or refused end; the text came back and was committed when the field was left.
