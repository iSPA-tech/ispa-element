---
'@ispa-tech/element-vue': patch
---

Form items keep ant-design's 24px bottom gap at zero specificity, so a margin class on the item wins and a parent's `space-y-*` replaces the gap (the last child keeps it), as with ant-design's layered styles.
