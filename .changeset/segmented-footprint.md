---
'@ispa-tech/element-vue': patch
---

`i-segmented` now has the footprint its contract states: 28px at `sm` and 36px at `md`, the heights of `i-button` sm and md. The track padding used to be added on top of the option height, so a group stood 8px taller than the buttons beside it. The Blade `x-ispa::segmented` gets the same fix.
