---
'@ispa-tech/element-contracts': minor
'@ispa-tech/element-core': minor
'@ispa-tech/element-vue': minor
'@ispa-tech/element-alpine': minor
---

New `i-back-to-top` (and `<x-ispa::back-to-top>`, `ispaBackToTop` in `ispa-tech/element-blade`): a round button that appears after the visitor has scrolled down, with an optional ring showing the reading progress. A press scrolls to the top and moves keyboard focus into the page. Core gains `observeScroll` (position, progress and direction, throttled to one call per frame) and `scrollToTop`.
