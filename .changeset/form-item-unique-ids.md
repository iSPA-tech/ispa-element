---
'@ispa-tech/element-vue': patch
'@ispa-tech/element-contracts': patch
---

Two forms on one page no longer share a field id.

A list filter and an edit dialog that both have a field `email` gave both controls the id `form_item_email`, so a click on the second label focused the field of the first form and a screen reader read the wrong label. The first item now keeps the plain id and a later one gets a suffix of its own. Nothing changes for a page with one form, or for forms that have a `name`: give each form a `name` when a page or a test selects a field by its id.
