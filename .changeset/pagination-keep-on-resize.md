---
'@ispa-tech/element-core': minor
'@ispa-tech/element-vue': minor
'@ispa-tech/element-react': minor
'@ispa-tech/element-svelte': minor
'@ispa-tech/element-react-native': minor
'@ispa-tech/element-contracts': minor
---

Pagination: `keepOnResize` says what stays after a new page size: `item`, the first item on screen, or `page`, the number of the page. `ITable` takes it in its `pagination`. The defaults do not change: `item` in Vue, `page` in React, Svelte, React Native and Flutter (`IPaginationKeep`). `element-core` exports the rule as `pageAfterResize`.
