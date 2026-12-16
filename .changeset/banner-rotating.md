---
'@ispa-tech/element-contracts': minor
'@ispa-tech/element-vue': minor
'@ispa-tech/element-alpine': minor
---

`i-banner` and `<x-ispa::banner>` take `messages` (plain-text strings) and `interval`: two or more messages turn over one at a time, with previous, pause and next buttons. Rotation waits while the pointer is over the banner, while the focus is inside it and while the page is in the background, and never runs under reduced motion (then previous and next still work). Only the current message is visible and read; there is no live region while it rotates by itself, and a change made with the buttons is announced politely once. New strings `ispa.banner.pause`, `.play`, `.previous` and `.next`. A banner without `messages` is unchanged.
