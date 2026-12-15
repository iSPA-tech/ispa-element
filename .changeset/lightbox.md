---
'@ispa-tech/element-contracts': minor
'@ispa-tech/element-core': minor
'@ispa-tech/element-vue': minor
'@ispa-tech/element-alpine': minor
---

New `i-lightbox` (and `<x-ispa::lightbox>`, `ispaLightbox` in `ispa-tech/element-blade`): a thumbnail grid whose thumbnails are real links to the full images, opening a native `<dialog>` with previous and next (wrapping), a counter, caption, swipe, zoom and Escape that returns focus to the thumbnail. The full file is requested only when it opens. Core gains `wrapIndex`, `nextZoom` and `swipeDirection`; Alpine exports `lockBodyScroll` from its dialog module.
