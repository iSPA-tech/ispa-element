---
'@ispa-tech/element-core': patch
'@ispa-tech/element-css': patch
'@ispa-tech/element-react': patch
---

React: `ITree` takes `empty` and says "No data" when it has no nodes. `ITimeRangePicker` takes `allowOvernight`, which keeps an end before the start and says "Next day", and `autoSwap`: true swaps the two and says "Swapped", false refuses the pair and says why. Without either prop the two still swap without a word.

A tree whose nodes arrive later shows "No data" until they do. Pass `empty` for what should show meanwhile (`empty=""` for nothing), and move a message of the page's own for an empty tree into it, or the page shows two.
