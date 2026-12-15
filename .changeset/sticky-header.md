---
'@ispa-tech/element-contracts': minor
'@ispa-tech/element-core': minor
'@ispa-tech/element-vue': minor
'@ispa-tech/element-alpine': minor
---

New `i-sticky-header` (and `<x-ispa::sticky-header>`, `ispaStickyHeader` in `ispa-tech/element-blade`): the frame for the site's header that slides away while the visitor scrolls down and comes back on the way up. Keyboard focus inside it, an open `<details>` or an expanded control keeps it shown, and without JavaScript it is a plain sticky header. Core gains `watchStickyHeader` and `stickyHeaderState`.
