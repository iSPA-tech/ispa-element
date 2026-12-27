---
'@ispa-tech/element-core': patch
'@ispa-tech/element-vue': patch
'@ispa-tech/element-react': patch
---

A modal, drawer, lightbox or Vue confirm over another one: when both close in one update, or the lower one closes first, the focus goes back to the control of the page that opened the lower one, in any order of the markup. It used to be lost. The focus also goes back when the page removes an open dialog instead of closing it. New in the core: `keepFocus(dialog)`.
