---
'@ispa-tech/element-core': patch
'@ispa-tech/element-vue': patch
'@ispa-tech/element-alpine': patch
'@ispa-tech/element-tokens': patch
---

Fixes from the review of the media, content and time components: the carousel reports only positions it can reach, a
ticker fed after mount loops, a failed image retries a new `src`, a sortable list can be reordered by pressing handles,
and reduced motion no longer spins endless animations. The Blade views carry the same fixes.
