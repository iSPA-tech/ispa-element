---
'@ispa-tech/element-contracts': minor
'@ispa-tech/element-core': minor
'@ispa-tech/element-vue': minor
'@ispa-tech/element-alpine': minor
---

New `i-sortable-list` (and `<x-ispa::sortable-list>` with `<x-ispa::sortable-list.item>`, `ispaSortableList` in `ispa-tech/element-blade`): a list the visitor reorders with a handle. From the keyboard, Space or Enter on a handle picks the item up, the arrows, Home and End move it, Space or Enter drops it, Escape puts it back and Tab drops it and moves on; the focus stays on the handle and a live region announces every step. A pointer drag uses pointer capture and `touch-action: none`, with no auto-scroll. `update:modelValue` and `change` fire once, on the drop. In Blade the hidden `name[]` inputs move with the rows, so a plain form post sends the new order. Core gains `moveItem`, the `sortableKeys` reducer, `pointerTarget`, `slideOffset` and `startPointerSort`.
