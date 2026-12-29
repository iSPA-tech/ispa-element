---
"@ispa-tech/element-svelte": patch
"@ispa-tech/element-astro": patch
---

`ITimeRangePicker` takes `autoSwap` and `allowOvernight`, which work as in `<ispa-picker>`. Without both nothing changes: an end before the start swaps the two without a word.
