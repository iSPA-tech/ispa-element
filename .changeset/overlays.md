---
'@ispa-tech/element-vue': minor
'@ispa-tech/element-contracts': minor
---

New `i-dropdown`, `i-menu` (with `i-menu-item` and `i-menu-divider`), `i-popover` and `i-pagination`, with `replaces` blocks for their antd tags. The dropdown opens on hover after 0.15s, on click or on the context menu, closes on an outside click, on Escape and after an item is chosen; the menu moves with the arrow keys, Home, End and type-ahead and reports `{ key, keyPath, domEvent }`; the pagination shows antd's page windows and emits `change(page, pageSize)`. Floating panels open inside an open dialog so a modal does not hide them.
