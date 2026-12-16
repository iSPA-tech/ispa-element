---
'@ispa-tech/element-contracts': minor
'@ispa-tech/element-core': minor
'@ispa-tech/element-vue': minor
'@ispa-tech/element-alpine': minor
---

New `i-read-more` (and `<x-ispa::read-more>`, `ispaReadMore` in `ispa-tech/element-blade`): a block of text cut to a number of lines, with a button that shows the rest and takes it back. The button exists only when the text is really cut off, and it is added or removed when the box is resized or the web fonts load. Its row is reserved until the first measurement, and without JavaScript the Blade view shows the whole text. Core gains `isClamped` and `watchClamp`.
