---
'@ispa-tech/element-tokens': minor
'@ispa-tech/element-contracts': minor
'@ispa-tech/element-vue': minor
---

`i-countdown` and `<x-ispa::countdown>` take `look="flip"`: each unit is a taller card with two `tabular-nums` digits, a hairline across the middle and the unit word below. The card keeps its size before the script runs and in the ended state, and the accessible text is unchanged (the cards stay `aria-hidden`). Under the expressive preset only the digit that changed turns in with `rotateX` and a perspective over 300ms (transform and opacity); calm and reduced motion change it at once. New token `--animate-flip`. The default look renders exactly as before.
