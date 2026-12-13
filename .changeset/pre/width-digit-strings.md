---
'@ispa-tech/element-vue': patch
---

A modal or drawer `width` or `height` given as a string of digits (`width="480"`) is read as pixels, as Ant Design does. It used to be written as an invalid CSS length and ignored, so such drawers and modals fell back to another width.
