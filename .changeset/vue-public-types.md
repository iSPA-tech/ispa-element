---
"@ispa-tech/element-vue": patch
---

Exports four types that a page needs to write out by name: `FormRule` (the `rules` of a form and a form item), `NamePath` (the names given to `validate()` and the other methods of a form), `TableColumn` (the `columns` of a table) and `MenuClick` (what a menu gives with `click`). Until now `import { type FormRule } from '@ispa-tech/element-vue'` failed. Types only, so the bundle is the same.
