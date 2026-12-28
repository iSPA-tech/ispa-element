---
'@ispa-tech/element-alpine': patch
---

`ispaTimePicker` with `range` takes `allowOvernight`, which keeps an end before the start and says "Next day", and `autoSwap`: true swaps the two and says "Swapped", false refuses the pair, marks the end and posts neither end until the two are in order. Without either option the two still swap without a word.
