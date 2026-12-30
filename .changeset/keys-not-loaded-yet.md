---
"@ispa-tech/element-core": patch
"@ispa-tech/element-vue": patch
"@ispa-tech/element-react": patch
"@ispa-tech/element-react-native": patch
"@ispa-tech/element-svelte": patch
---

Tree and ChipGroup in Vue, React, Svelte and React Native: a checked key whose node or option is not loaded yet stays in the value. Before, ticking any other box of a tree with `loadData`, or any chip of a group with several values, took it away without a word. A native form posts such a value of a ChipGroup with a `name` as well, and of the Svelte tree.

This changes what you save when a key no longer exists: it has no box, so the person cannot take it away, and it is sent back at each save. If your server refuses unknown keys, drop them when everything is loaded: `checked = checked.filter((key) => allKeys.has(key))`.
