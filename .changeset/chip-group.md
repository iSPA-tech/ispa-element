---
'@ispa-tech/element-contracts': minor
'@ispa-tech/element-vue': minor
---

New `i-chip-group` (and `<x-ispa::chip-group>` in `ispa-tech/element-blade`): a set of pills to pick one value or several, such as a category filter. The chips are native radios or checkboxes, so a plain GET form sends `type[]=a&type[]=b` (or one value) with script off. A chosen chip shows a check mark, not only a colour. Options take an optional `count` and `disabled`; `size="sm"` keeps a 44px hit area, `wrap` off gives one row that scrolls sideways with scroll snap, and `autoSubmit` submits the closest form on a change.
