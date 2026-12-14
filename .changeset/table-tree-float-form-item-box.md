---
'@ispa-tech/element-vue': patch
---

ant-design parity: a tree row's indent and expand button float as in ant-design, so block content in the first cell stays on the same line; a form item in an `i-box` takes the box's spacing and keeps no gap as its last child, as an ant-design item did; a horizontal item's row wraps as ant-design's does, so a label sits above a control that does not fit beside it; child-spacing classes on a form (`space-y-*`, `divide-*`, `*:` variants, `i-box`) also reach its items through the form's fieldset.
