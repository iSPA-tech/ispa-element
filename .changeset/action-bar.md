---
'@ispa-tech/element-contracts': minor
'@ispa-tech/element-vue': minor
'@ispa-tech/element-alpine': minor
---

New `i-action-bar` (and `<x-ispa::action-bar>`, `ispaActionBar` in `ispa-tech/element-blade`): a bar pinned to the bottom of the window for "you have unsaved changes" or "{n} selected", with the page's own buttons in an `actions` slot. Closed it is `hidden` and `inert`; it never takes focus and ignores Escape. In Blade, send `ispa-action-bar` with `{ open, count }` to open, close or update it.
