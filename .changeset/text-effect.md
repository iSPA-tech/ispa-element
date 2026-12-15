---
'@ispa-tech/element-contracts': minor
'@ispa-tech/element-core': minor
'@ispa-tech/element-vue': minor
'@ispa-tech/element-alpine': minor
---

New `i-text-effect` (and `<x-ispa::text-effect>`, `ispaTextEffect` in `ispa-tech/element-blade`): a headline whose words enter with a mask, a stagger, a sweeping highlight or a rotating keyword. The full text is real text in the server HTML and is never hidden by a bare class; an element already on screen (the LCP headline) is shown at once and only an element below the fold waits for its reveal; every motion class is behind the expressive variant. The rotating keyword is off by default and has a pause button when it runs; it never runs under reduced motion. Core gains `createRotator`; Vue gains the `useReveal` composable.
