---
"@ispa-tech/element-html": patch
---

`<ispa-picker>` with two times takes `auto-swap` and `allow-overnight`. `auto-swap` swaps an end before the start and says "Swapped"; `auto-swap="false"` refuses the pair, marks the end with the reason, keeps the values of the native inputs and takes their `name` away until the pair is in order, so that the form sends neither end; `allow-overnight` keeps the pair and says "Next day". Without both attributes nothing changes: the two swap without a word.
