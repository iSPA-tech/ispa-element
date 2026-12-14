---
'@ispa-tech/element-vue': patch
---

Form items in an `i-box` keep ant-design's 24px gap except the last one, and a horizontal item's control takes its content as its flex basis (ant-design's `flex: 1 1 auto`), so a control that does not fit beside its label wraps below it.
