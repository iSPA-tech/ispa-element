---
'@ispa-tech/element-contracts': minor
'@ispa-tech/element-core': minor
'@ispa-tech/element-vue': minor
---

`i-text-effect` and `<x-ispa::text-effect>` take `effect="circle"`: the text laid around a circle with SVG `textPath`, as a badge or a seal, with `size` (width in px, default 120) and `speed` (`slow`, `normal` or `none`). The real text is in the page once, visually hidden, and the ring is hidden from assistive technology, so it is decorative only. The ring turns inside its box, only under the expressive motion preset and never under reduced motion; without the preset it is a still ring. Core gains `circleLayout`, `circleSpeed` and `CIRCLE_PATH`.
