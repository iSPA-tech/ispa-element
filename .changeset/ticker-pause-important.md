---
'@ispa-tech/element-vue': patch
---

`i-ticker` (and `<x-ispa::ticker>` in `ispa-tech/element-blade`) pauses again on sites that build Tailwind with `important`. The pause button, a hidden tab, the pointer and focus inside the line all stop the loop.

In that mode every utility is `!important`, so the `!` on the pause rules decided nothing. They tied with the loop's animation rule on specificity, and that rule came later in the stylesheet. The button then changed its state, but the line kept moving.

The animation rule now sits in `:where()`, so it is one class specific and the pause rules win in both modes. A test compiles the track classes of both adapters with and without `important` and checks the result in Chromium.
