---
'@ispa-tech/element-vue': minor
'@ispa-tech/element-contracts': minor
---

New `i-modal` and `i-drawer` on a native modal dialog, with `replaces` blocks for `a-modal` and `a-drawer`. They keep antd's footprints (modal 520px wide, 100px from the top, 20px 24px padding; drawer 378px, header 16px 24px, body 24px), close on Escape and on the mask unless turned off, return the focus to the opener, stack when nested, and lock the page scroll once.
