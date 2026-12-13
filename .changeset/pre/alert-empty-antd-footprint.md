---
'@ispa-tech/element-vue': patch
---

`i-alert` and `i-empty` keep the footprint of the Ant Design Vue 4 components they replace. An alert with a message is 40px high (it was 52px) and one with a title and a description is 88px, with no bottom margin. An empty state has a 100px image area, an 8px gap and a 22px title, 130px high with a title only (it was taller, with 32px of padding above and below). The Blade `x-ispa::alert` and `x-ispa::empty` get the same fix.
