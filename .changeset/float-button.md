---
'@ispa-tech/element-contracts': minor
'@ispa-tech/element-core': minor
'@ispa-tech/element-vue': minor
'@ispa-tech/element-alpine': minor
---

New `i-float-button` (and `<x-ispa::float-button>`, `ispaFloatButton` in `ispa-tech/element-blade`): round buttons fixed to the bottom corner for a call, a chat or an email, alone or behind one main button that opens them (`aria-expanded`, Escape, a press outside). The stack keeps clear of the device's safe area. It sets `--ispa-float-offset-end` or `--ispa-float-offset-start` on the page's root element, and `back-to-top` on the same side now sits above the stack instead of over it; without a float button nothing changes. Core gains `watchFloatOffset`.
