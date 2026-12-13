---
'@ispa-tech/element-contracts': patch
'@ispa-tech/element-codemod': patch
---

The `a-empty` contract maps `description` to the `title` of `i-empty`, so a migrated empty state shows its one message once. The codemod leaves an element alone, and reports it, when `<script setup>` binds a name Vue would render for the new tag (an `iAlert` helper next to `<i-alert>`).
