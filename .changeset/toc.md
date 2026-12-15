---
'@ispa-tech/element-contracts': minor
'@ispa-tech/element-core': minor
'@ispa-tech/element-vue': minor
'@ispa-tech/element-alpine': minor
---

New `i-toc` (and `<x-ispa::toc>`, `ispaToc` in `ispa-tech/element-blade`): a table of contents of real links to the headings of a long page. The heading being read gets `aria-current="location"`, a click scrolls and updates the address bar, and under 1024px the list sits behind a button (without JavaScript it stays open). Core gains `observeHeadings`.
