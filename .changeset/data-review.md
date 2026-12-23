---
'@ispa-tech/element-core': patch
'@ispa-tech/element-vue': patch
'@ispa-tech/element-alpine': patch
'@ispa-tech/element-contracts': patch
---

Fixes from the review of the data and navigation components, the same in Vue, Alpine and Blade.

- Timeline progress follows a scrolling panel, new items and a change of the motion setting.
- Tree: a click on a parent leaves disabled nodes as they are. A field in a node or in a sortable table header keeps its own keys.
- Pricing toggle keeps the choice itself when `v-model` is left out. Plan compare and rating summary read numeric text.
- Table: records without a key field get a unique key, and a table inside a table works on its own.
- Pagination shows the last page for a page past the end. Stat tile shows no trend without a value.
- Tabs, collapse and segmented compare keys as text; an unknown tab key shows the first enabled tab.
- Badge: `variant` wins over `type`. Button: an `href` makes it a link.
- Addresses and colours from data are checked before they are written to the page.
- Blade: numbers round as in the browser, ids differ between responses, list props take a Collection, and the page size select of a table works beside `pageSize`.
