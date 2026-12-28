---
"@ispa-tech/element-html": patch
---

`<ispa-picker>` with two times takes `auto-swap` and `allow-overnight`. `auto-swap` swaps an end before the start and says "Swapped"; `auto-swap="false"` refuses the pair, marks the end with the reason and leaves the native inputs as they were; `allow-overnight` keeps the pair and says "Next day". Without both attributes nothing changes: the two swap without a word.
