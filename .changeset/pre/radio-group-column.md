---
'@ispa-tech/element-vue': patch
---

A radio group that the page stacks in a column (`class="flex flex-col"`) keeps its radios at the start edge, as Ant Design did. The group centred its radios on the cross axis, which in a column is horizontal, so every radio sat in the middle and the last one, which has no trailing margin, sat off the others' line.
