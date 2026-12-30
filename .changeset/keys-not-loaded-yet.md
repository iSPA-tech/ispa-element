---
"@ispa-tech/element-core": patch
"@ispa-tech/element-vue": patch
"@ispa-tech/element-react": patch
---

Tree and ChipGroup: a checked key whose node or option is not loaded yet stays in the value. Before, ticking any other box of a tree with `loadData`, or any chip of a group with several values, took it away without a word.
