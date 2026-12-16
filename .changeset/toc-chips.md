---
'@ispa-tech/element-contracts': minor
'@ispa-tech/element-core': minor
'@ispa-tech/element-vue': minor
'@ispa-tech/element-alpine': minor
---

`i-toc` and `<x-ispa::toc>` take `layout="chips"`: the headings become one row of chips that scrolls sideways on its own, with the chip being read kept in view (the row scrolls, never the page). `sticky` pins the row to the top of the page. The default list layout is unchanged. New core helpers `chipStripTarget` and `scrollChipIntoStrip`.
