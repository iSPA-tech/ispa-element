---
'@ispa-tech/element-contracts': minor
'@ispa-tech/element-core': minor
'@ispa-tech/element-vue': minor
'@ispa-tech/element-alpine': minor
---

New `i-code-block` (and `<x-ispa::code-block>`, `ispaCodeBlock` in `ispa-tech/element-blade`): a block of code with a copy button, or several blocks as tabs (npm, pnpm, yarn). The panels share one grid cell, so the block keeps the height of the tallest and nothing below moves when the tab changes. Blocks with the same `group` share the chosen tab on the page and in `localStorage`. There is no syntax highlighting; a panel slot takes a site's own highlighted markup. Core gains `readCodeTab`, `chooseCodeTab` and `watchCodeTab`.
